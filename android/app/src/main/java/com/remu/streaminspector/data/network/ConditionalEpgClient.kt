package com.remu.streaminspector.data.network

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.InputStream

sealed interface ConditionalFetchResult {
    data class NotModified304(
        val etag: String?,
        val lastModified: String?
    ) : ConditionalFetchResult

    data class Updated(
        val bodyStream: InputStream,
        val etag: String?,
        val lastModified: String?,
        val closeAction: () -> Unit
    ) : ConditionalFetchResult

    data class Failed(val code: Int?, val message: String) : ConditionalFetchResult
}

/**
 * Tải EPG có điều kiện bằng ETag & Last-Modified.
 * Tránh tải lại và parse XML nhiều MB khi server trả 304 Not Modified.
 */
class ConditionalEpgClient(private val client: OkHttpClient) {

    suspend fun fetchIfChanged(
        url: String,
        cachedEtag: String?,
        cachedLastModified: String?
    ): ConditionalFetchResult = withContext(Dispatchers.IO) {
        val builder = Request.Builder().url(url)
        if (!cachedEtag.isNullOrBlank()) {
            builder.header("If-None-Match", cachedEtag)
        }
        if (!cachedLastModified.isNullOrBlank()) {
            builder.header("If-Modified-Since", cachedLastModified)
        }

        val response = try {
            client.newCall(builder.build()).execute()
        } catch (ex: Exception) {
            return@withContext ConditionalFetchResult.Failed(null, ex.message ?: "Network error")
        }

        when {
            response.code == 304 -> {
                response.close()
                ConditionalFetchResult.NotModified304(
                    etag = response.header("ETag") ?: cachedEtag,
                    lastModified = response.header("Last-Modified") ?: cachedLastModified
                )
            }

            response.isSuccessful -> {
                val body = response.body
                if (body == null) {
                    response.close()
                    ConditionalFetchResult.Failed(response.code, "Empty EPG payload")
                } else {
                    ConditionalFetchResult.Updated(
                        bodyStream = body.byteStream(),
                        etag = response.header("ETag"),
                        lastModified = response.header("Last-Modified"),
                        closeAction = { response.close() }
                    )
                }
            }

            else -> {
                val code = response.code
                response.close()
                ConditionalFetchResult.Failed(code, "HTTP $code")
            }
        }
    }
}
