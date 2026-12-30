package com.remu.streaminspector.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.remu.streaminspector.data.local.dao.EpgProgramDao
import com.remu.streaminspector.data.local.dao.HealthCheckDao
import com.remu.streaminspector.data.local.dao.SourceDao
import com.remu.streaminspector.data.local.entity.EpgProgramEntity
import com.remu.streaminspector.data.local.entity.HealthCheckEntity
import com.remu.streaminspector.data.local.entity.SourceEntity

@Database(
    entities = [
        SourceEntity::class,
        EpgProgramEntity::class,
        HealthCheckEntity::class
    ],
    version = 1,
    exportSchema = true
)
abstract class StreamInspectorDatabase : RoomDatabase() {
    abstract fun sourceDao(): SourceDao
    abstract fun epgProgramDao(): EpgProgramDao
    abstract fun healthCheckDao(): HealthCheckDao

    companion object {
        const val DB_NAME = "stream_inspector.db"
        const val DEFAULT_LOG_RETENTION_DAYS = 7L

        @Volatile
        private var INSTANCE: StreamInspectorDatabase? = null

        fun getInstance(context: Context): StreamInspectorDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext, // Luôn dùng applicationContext để tránh leak Activity
                    StreamInspectorDatabase::class.java,
                    DB_NAME
                )
                    .setJournalMode(JournalMode.WRITE_AHEAD_LOGGING)
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}
