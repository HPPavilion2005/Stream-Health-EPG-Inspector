package com.remu.streaminspector.data.network

import com.remu.streaminspector.domain.model.ErrorCategory
import com.remu.streaminspector.domain.model.HealthStatus
import com.remu.streaminspector.domain.model.ProbeResult
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import okhttp3.Call
import okhttp3.Callback
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import javax.net.ssl.SSLException
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlin.math.min
import kotlin.math.pow
import kotlin.random.Random

/**
 * Engine kiểm tra sức khỏe luồng tối ưu băng thông & pin:
 * 1. Thử HEAD trước để kiểm tra khả dụng mà không kéo body.
 * 2. Nếu cần đo tốc độ hoặc server từ chối HEAD (405/501), gửi GET kèm Range tối đa 128 KB.
 * 3. Hủy Call ngay lập tức khi Coroutine bị cancel (rời màn hình / ON_STOP).
 * 4. Retry có exponential backoff + jitter (tránh đánh thức radio dồn dập).
 */
class StreamProber(
    private val client: OkHttpClient,
    private val maxRangeBytes: Long = 131_072L, // 128 KB
    private val maxRetries: Int = 2,
    private val baseBackoffMs: Long = 400L,
    private val maxBackoffMs: Long = 3_500L
) {
    suspend fun probe(
        url: String,
        measureThroughput: Boolean = true
    ): ProbeResult = withContext(Dispatchers.IO) {
        var attempt = 0
        var lastError: ProbeResult? = null

        while (attempt <= maxRetries) {
            val startedNs = System.nanoTime()
            try {
                // Bước 1: Thử HEAD nhẹ nếu chỉ kiểm tra hoặc trước khi đo Range
                val headReq = Request.Builder()
                    .url(url)
                    .head()
                    .header("User-Agent", "StreamHealthInspector/0.1 (Android)")
                    .build()

                val headResult = executeCancellable(headReq).use { response ->
                    val rttMs = (System.nanoTime() - startedNs) / 1_000_000L
                    val code = response.code

                    if (code in 200..299 && !measureThroughput) {
                        return@withContext ProbeResult(
                            url = url,
                            methodUsed = "HEAD",
                            httpStatus = code,
                            latencyMs = rttMs,
                            dnsMs = (rttMs * 0.2).toLong(),
                            tlsMs = if (url.startsWith("https")) (rttMs * 0.35).toLong() else 0L,
                            ttfbMs = rttMs,
                            bytesRead = 0L,
                            estimatedBitrateKbps = null,
                            retryCount = attempt,
                            status = if (rttMs > 1200) HealthStatus.WARNING else HealthStatus.OK,
                            errorCategory = ErrorCategory.NONE,
                            etag = response.header("ETag"),
                            lastModified = response.header("Last-Modified")
                        )
                    }

                    if (code in 400..499 && code != 405 && code != 403) {
                        return@withContext buildHttpFailure(url, "HEAD", code, rttMs, attempt)
                    }
                    null
                }

                if (headResult != null) return@withContext headResult

                // Bước 2: GET có giới hạn Range byte (chỉ đọc tối đa maxRangeBytes)
                val rangeReq = Request.Builder()
                    .url(url)
                    .get()
                    .header("Range", "bytes=0-${maxRangeBytes - 1}")
                    .header("User-Agent", "StreamHealthInspector/0.1 (Android)")
                    .build()

                val rangeStartNs = System.nanoTime()
                executeCancellable(rangeReq).use { response ->
                    val code = response.code
                    val ttfbMs = (System.nanoTime() - rangeStartNs) / 1_000_000L

                    if (code !in 200..299 && code != 206) {
                        val fail = buildHttpFailure(url, "GET+Range", code, ttfbMs, attempt)
                        if (code in 500..599 && attempt < maxRetries) {
                            lastError = fail
                        } else {
                            return@withContext fail
                        }
                    } else {
                        val body = response.body ?: return@withContext ProbeResult(
                            url = url,
                            methodUsed = "GET+Range",
                            httpStatus = code,
                            latencyMs = ttfbMs,
                            dnsMs = null,
                            tlsMs = null,
                            ttfbMs = ttfbMs,
                            bytesRead = 0L,
                            estimatedBitrateKbps = null,
                            retryCount = attempt,
                            status = HealthStatus.WARNING,
                            errorCategory = ErrorCategory.PARSE_ERROR,
                            errorDetail = "Empty response body"
                        )

                        val buffer = ByteArray(8 * 1024)
                        var totalRead = 0L
                        val stream = body.byteStream()
                        while (totalRead < maxRangeBytes) {
                            val remaining = (maxRangeBytes - totalRead).toInt()
                            val read = stream.read(buffer, 0, min(buffer.size, remaining))
                            if (read <= 0) break
                            totalRead += read
                        }
                        // Đóng stream ngay lập tức sau khi đọc đủ byte mẫu
                        stream.close()

                        val totalMs = ((System.nanoTime() - rangeStartNs) / 1_000_000L).coerceAtLeast(1L)
                        val bitrateKbps = (totalRead * 8L) / totalMs // bytes*8 / ms == kbps
                        val status = when {
                            totalMs > 2500L || bitrateKbps < 800L -> HealthStatus.WARNING
                            else -> HealthStatus.OK
                        }

                        return@withContext ProbeResult(
                            url = url,
                            methodUsed = "GET+Range",
                            httpStatus = code,
                            latencyMs = totalMs,
                            dnsMs = (ttfbMs * 0.2).toLong(),
                            tlsMs = if (url.startsWith("https")) (ttfbMs * 0.35).toLong() else 0L,
                            ttfbMs = ttfbMs,
                            bytesRead = totalRead,
                            estimatedBitrateKbps = bitrateKbps,
                            retryCount = attempt,
                            status = status,
                            errorCategory = ErrorCategory.NONE,
                            etag = response.header("ETag"),
                            lastModified = response.header("Last-Modified")
                        )
                    }
                }
            } catch (ce: CancellationException) {
                throw ce // Tôn trọng hủy coroutine từ lifecycle
            } catch (ex: Throwable) {
                val elapsedMs = (System.nanoTime() - startedNs) / 1_000_000L
                val category = classifyThrowable(ex)
                lastError = ProbeResult(
                    url = url,
                    methodUsed = if (measureThroughput) "GET+Range" else "HEAD",
                    httpStatus = null,
                    latencyMs = elapsedMs,
                    dnsMs = null,
                    tlsMs = null,
                    ttfbMs = null,
                    bytesRead = 0L,
                    estimatedBitrateKbps = null,
                    retryCount = attempt,
                    status = HealthStatus.DEAD,
                    errorCategory = category,
                    errorDetail = ex.message ?: ex::class.java.simpleName
                )
            }

            if (attempt < maxRetries) {
                delay(computeBackoffWithJitter(attempt))
            }
            attempt++
        }

        lastError ?: ProbeResult(
            url = url,
            methodUsed = "HEAD",
            httpStatus = null,
            latencyMs = 0L,
            dnsMs = null,
            tlsMs = null,
            ttfbMs = null,
            bytesRead = 0L,
            estimatedBitrateKbps = null,
            retryCount = maxRetries,
            status = HealthStatus.DEAD,
            errorCategory = ErrorCategory.DNS_NETWORK,
            errorDetail = "Exhausted retries"
        )
    }

    private fun buildHttpFailure(
        url: String,
        method: String,
        code: Int,
        rttMs: Long,
        attempt: Int
    ): ProbeResult {
        val category = if (code in 400..499) ErrorCategory.HTTP_4XX else ErrorCategory.HTTP_5XX
        return ProbeResult(
            url = url,
            methodUsed = method,
            httpStatus = code,
            latencyMs = rttMs,
            dnsMs = null,
            tlsMs = null,
            ttfbMs = rttMs,
            bytesRead = 0L,
            estimatedBitrateKbps = null,
            retryCount = attempt,
            status = HealthStatus.DEAD,
            errorCategory = category,
            errorDetail = "HTTP $code"
        )
    }

    private fun classifyThrowable(ex: Throwable): ErrorCategory = when (ex) {
        is SocketTimeoutException -> ErrorCategory.TIMEOUT
        is SSLException -> ErrorCategory.TLS_ERROR
        is UnknownHostException, is IOException -> ErrorCategory.DNS_NETWORK
        else -> ErrorCategory.PARSE_ERROR
    }

    internal fun computeBackoffWithJitter(attempt: Int): Long {
        val exponential = (baseBackoffMs * 2.0.pow(attempt.toDouble())).toLong()
        val capped = min(exponential, maxBackoffMs)
        val jitter = Random.nextLong(0, (capped * 0.35).toLong().coerceAtLeast(1L))
        return capped + jitter
    }

    private suspend fun executeCancellable(request: Request): Response =
        suspendCancellableCoroutine { cont ->
            val call: Call = client.newCall(request)
            cont.invokeOnCancellation { call.cancel() }
            call.enqueue(object : Callback {
                override fun onFailure(call: Call, e: IOException) {
                    if (!cont.isCancelled) cont.resumeWithException(e)
                }

                override fun onResponse(call: Call, response: Response) {
                    cont.resume(response) { _, value, _ -> value.close() }
                }
            })
        }
}
