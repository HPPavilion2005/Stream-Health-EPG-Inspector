package com.remu.streaminspector.data.local.entity

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "sources",
    indices = [
        Index(value = ["url"], unique = true),
        Index(value = ["status"])
    ]
)
data class SourceEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val url: String,
    val type: String, // "M3U" | "XMLTV"
    val status: String, // "OK" | "WARNING" | "DEAD"
    val channelCount: Int = 0,
    val lastCheckedEpochMs: Long = 0,
    val lastLatencyMs: Long? = null,
    val etag: String? = null,
    val lastModified: String? = null,
    val cacheHit304: Boolean = false
)
