package com.remu.streaminspector.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.remu.streaminspector.data.local.entity.SourceEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface SourceDao {
    @Query("SELECT * FROM sources ORDER BY name ASC")
    fun observeAll(): Flow<List<SourceEntity>>

    @Query("SELECT * FROM sources WHERE id = :id")
    suspend fun getById(id: Long): SourceEntity?

    @Query("SELECT * FROM sources")
    suspend fun getAllOnce(): List<SourceEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(source: SourceEntity): Long

    @Update
    suspend fun update(source: SourceEntity)

    @Query(
        """
        UPDATE sources
        SET status = :status,
            lastCheckedEpochMs = :checkedAtMs,
            lastLatencyMs = :latencyMs,
            etag = COALESCE(:etag, etag),
            lastModified = COALESCE(:lastModified, lastModified),
            cacheHit304 = :cacheHit304
        WHERE id = :sourceId
        """
    )
    suspend fun updateProbeMeta(
        sourceId: Long,
        status: String,
        checkedAtMs: Long,
        latencyMs: Long?,
        etag: String?,
        lastModified: String?,
        cacheHit304: Boolean
    )

    @Query("DELETE FROM sources WHERE id = :id")
    suspend fun deleteById(id: Long)
}
