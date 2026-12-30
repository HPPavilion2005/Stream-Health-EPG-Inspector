package com.remu.streaminspector.worker

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.remu.streaminspector.data.local.StreamInspectorDatabase
import java.util.concurrent.TimeUnit

class LogRetentionWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val db = StreamInspectorDatabase.getInstance(applicationContext)
        val logCutoffMs = System.currentTimeMillis() -
            TimeUnit.DAYS.toMillis(StreamInspectorDatabase.DEFAULT_LOG_RETENTION_DAYS)
        val epgCutoffMs = System.currentTimeMillis() - TimeUnit.HOURS.toMillis(12)

        db.healthCheckDao().deleteOlderThan(logCutoffMs)
        db.epgProgramDao().deleteExpired(epgCutoffMs)
        return Result.success()
    }
}
