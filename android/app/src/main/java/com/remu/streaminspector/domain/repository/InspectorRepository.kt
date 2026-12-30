package com.remu.streaminspector.domain.repository

import com.remu.streaminspector.domain.model.EpgProgram
import com.remu.streaminspector.domain.model.HealthCheckRecord
import com.remu.streaminspector.domain.model.StreamSource
import kotlinx.coroutines.flow.Flow

interface InspectorRepository {
    val sources: Flow<List<StreamSource>>
    val epgPrograms: Flow<List<EpgProgram>>
    val healthLogs: Flow<List<HealthCheckRecord>>

    suspend fun upsertSource(name: String, url: String, type: String)
    suspend fun probeSourceNow(sourceId: Long)
    suspend fun purgeLogsOlderThanDays(days: Int): Int
}
