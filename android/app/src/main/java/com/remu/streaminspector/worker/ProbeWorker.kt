package com.remu.streaminspector.worker

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.remu.streaminspector.data.local.StreamInspectorDatabase
import com.remu.streaminspector.data.local.entity.HealthCheckEntity
import com.remu.streaminspector.data.network.NetworkClientFactory
import com.remu.streaminspector.data.network.StreamProber

/**
 * Worker quét định kỳ tuân thủ Doze Mode.
 * Không tạo WakeLock thủ công và dừng an toàn khi hệ thống thu hồi quota (`isStopped`).
 */
class ProbeWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val db = StreamInspectorDatabase.getInstance(applicationContext)
        val prober = StreamProber(NetworkClientFactory.create(applicationContext))
        val sources = db.sourceDao().getAllOnce()

        if (sources.isEmpty()) return Result.success()

        return try {
            for (source in sources) {
                if (isStopped) return Result.retry()

                val probe = prober.probe(url = source.url, measureThroughput = true)
                val now = System.currentTimeMillis()

                db.healthCheckDao().insert(
                    HealthCheckEntity(
                        sourceId = source.id,
                        channelId = source.name,
                        channelName = source.name,
                        streamUrl = source.url,
                        httpMethod = probe.methodUsed,
                        httpStatus = probe.httpStatus,
                        latencyMs = probe.latencyMs,
                        estimatedBitrateKbps = probe.estimatedBitrateKbps,
                        bytesRead = probe.bytesRead,
                        retryCount = probe.retryCount,
                        errorCategory = probe.errorCategory.name,
                        errorDetail = probe.errorDetail,
                        status = probe.status.name,
                        checkedAtEpochMs = now,
                        fromCache304 = probe.fromCache304
                    )
                )

                db.sourceDao().updateProbeMeta(
                    sourceId = source.id,
                    status = probe.status.name,
                    checkedAtMs = now,
                    latencyMs = probe.latencyMs,
                    etag = probe.etag,
                    lastModified = probe.lastModified,
                    cacheHit304 = probe.fromCache304
                )
            }
            Result.success()
        } catch (_: Exception) {
            if (runAttemptCount < 3) Result.retry() else Result.failure()
        }
    }
}
