package com.remu.streaminspector.worker

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

object WorkScheduler {
    private const val PERIODIC_PROBE_WORK = "periodic_stream_health_probe"
    private const val PERIODIC_RETENTION_WORK = "periodic_log_ttl_retention"

    /**
     * Đặt lịch quét nền tối ưu pin:
     * - Chỉ chạy khi có kết nối mạng (CONNECTED)
     * - Chỉ chạy khi pin không yếu (batteryNotLow)
     * - Flex interval giúp WorkManager gộp wakeup với các tác vụ hệ thống khác
     */
    fun schedulePeriodicProbes(context: Context, intervalHours: Long = 6L) {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .setRequiresBatteryNotLow(true)
            .build()

        val request = PeriodicWorkRequestBuilder<ProbeWorker>(
            repeatInterval = intervalHours,
            repeatIntervalTimeUnit = TimeUnit.HOURS,
            flexTimeInterval = 30,
            flexTimeIntervalUnit = TimeUnit.MINUTES
        )
            .setConstraints(constraints)
            .setBackoffCriteria(
                BackoffPolicy.EXPONENTIAL,
                15,
                TimeUnit.MINUTES
            )
            .build()

        WorkManager.getInstance(context.applicationContext).enqueueUniquePeriodicWork(
            PERIODIC_PROBE_WORK,
            ExistingPeriodicWorkPolicy.KEEP,
            request
        )
    }

    /**
     * Dọn log sức khỏe & EPG quá hạn (TTL 7 ngày) mỗi ngày một lần khi thiết bị nhàn rỗi.
     */
    fun scheduleRetentionCleanup(context: Context) {
        val constraints = Constraints.Builder()
            .setRequiresBatteryNotLow(true)
            .setRequiresStorageNotLow(false)
            .build()

        val request = PeriodicWorkRequestBuilder<LogRetentionWorker>(
            repeatInterval = 24,
            repeatIntervalTimeUnit = TimeUnit.HOURS
        )
            .setConstraints(constraints)
            .build()

        WorkManager.getInstance(context.applicationContext).enqueueUniquePeriodicWork(
            PERIODIC_RETENTION_WORK,
            ExistingPeriodicWorkPolicy.KEEP,
            request
        )
    }
}
