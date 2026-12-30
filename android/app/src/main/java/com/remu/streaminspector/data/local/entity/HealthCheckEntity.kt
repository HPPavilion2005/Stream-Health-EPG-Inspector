package com.remu.streaminspector.data.local.entity

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "health_checks",
    foreignKeys = [
        ForeignKey(
            entity = SourceEntity::class,
            parentColumns = ["id"],
            childColumns = ["sourceId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [
        Index(value = ["sourceId", "checkedAtEpochMs"]),
        Index(value = ["checkedAtEpochMs"]), // Tối ưu query dọn TTL
        Index(value = ["status"])
    ]
)
data class HealthCheckEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sourceId: Long,
    val channelId: String,
    val channelName: String,
    val streamUrl: String,
    val httpMethod: String,
    val httpStatus: Int?,
    val latencyMs: Long,
    val estimatedBitrateKbps: Long?,
    val bytesRead: Long,
    val retryCount: Int,
    val errorCategory: String,
    val errorDetail: String?,
    val status: String,
    val checkedAtEpochMs: Long,
    val fromCache304: Boolean = false
)
