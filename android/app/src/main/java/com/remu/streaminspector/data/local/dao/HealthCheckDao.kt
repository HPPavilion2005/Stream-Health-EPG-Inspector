package com.remu.streaminspector.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.Query
import com.remu.streaminspector.data.local.entity.HealthCheckEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface HealthCheckDao {
    @Query("SELECT * FROM health_checks ORDER BY checkedAtEpochMs DESC LIMIT :limit")
    fun observeRecent(limit: Int = 200): Flow<List<HealthCheckEntity>>

    @Query(
        """
        SELECT * FROM health_checks
        WHERE channelId = :channelId
        ORDER BY checkedAtEpochMs DESC
        LIMIT :limit
        """
    )
    fun observeByChannel(channelId: String, limit: Int = 20): Flow<List<HealthCheckEntity>>

    @Insert
    suspend fun insert(record: HealthCheckEntity): Long

    @Query("DELETE FROM health_checks WHERE checkedAtEpochMs < :cutoffMs")
    suspend fun deleteOlderThan(cutoffMs: Long): Int

    @Query("DELETE FROM health_checks")
    suspend fun clearAll(): Int
}
