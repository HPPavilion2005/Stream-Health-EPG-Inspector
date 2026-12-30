package com.remu.streaminspector

import android.app.Application
import com.remu.streaminspector.worker.WorkScheduler

class StreamInspectorApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // Lên lịch tác vụ nền an toàn qua WorkManager (tôn trọng Doze Mode)
        WorkScheduler.schedulePeriodicProbes(this, intervalHours = 6L)
        WorkScheduler.scheduleRetentionCleanup(this)
    }
}
