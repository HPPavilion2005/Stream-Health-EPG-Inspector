package com.remu.streaminspector.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.remu.streaminspector.data.local.entity.EpgProgramEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface EpgProgramDao {
    @Query(
        """
        SELECT * FROM epg_programs
        WHERE stopEpochMs >= :windowStartMs AND startEpochMs <= :windowEndMs
        ORDER BY startEpochMs ASC, channelName ASC
        """
    )
    fun observeInWindow(windowStartMs: Long, windowEndMs: Long): Flow<List<EpgProgramEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertBatch(items: List<EpgProgramEntity>)

    @Query("DELETE FROM epg_programs WHERE sourceId = :sourceId")
    suspend fun clearForSource(sourceId: Long)

    @Query("DELETE FROM epg_programs WHERE stopEpochMs < :cutoffMs")
    suspend fun deleteExpired(cutoffMs: Long): Int
}
