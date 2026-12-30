package com.remu.streaminspector.data.local.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "epg_programs",
    foreignKeys = [
        ForeignKey(
            entity = SourceEntity::class,
            parentColumns = ["id"],
            childColumns = ["sourceId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [
        Index(value = ["sourceId"]),
        Index(value = ["channelId", "startEpochMs"]),
        Index(value = ["stopEpochMs"])
    ]
)
data class EpgProgramEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sourceId: Long,
    val channelId: String,
    val channelName: String,
    val streamUrl: String,
    val title: String,
    val category: String,
    val rawStartTimestamp: String,
    val rawStopTimestamp: String,
    val startEpochMs: Long, // Luôn lưu UTC epoch millis
    val stopEpochMs: Long,
    val codec: String = "H.264",
    val container: String = "HLS"
)
