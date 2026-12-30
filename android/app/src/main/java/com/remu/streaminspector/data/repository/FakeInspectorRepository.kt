package com.remu.streaminspector.data.repository

import com.remu.streaminspector.domain.model.EpgProgram
import com.remu.streaminspector.domain.model.ErrorCategory
import com.remu.streaminspector.domain.model.HealthCheckRecord
import com.remu.streaminspector.domain.model.HealthStatus
import com.remu.streaminspector.domain.model.SourceType
import com.remu.streaminspector.domain.model.StreamSource
import com.remu.streaminspector.domain.repository.InspectorRepository
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.concurrent.TimeUnit

/**
 * Fake repository cho bản MVP có thể chạy ngay khi mở Android Studio.
 * Có thể thay thế bằng RoomInspectorRepository mà không sửa UI Compose.
 */
class FakeInspectorRepository : InspectorRepository {

    private val now = System.currentTimeMillis()

    private val _sources = MutableStateFlow(
        listOf(
            StreamSource(
                id = 1L,
                name = "VN Broadcast HLS",
                url = "https://cdn.example-vn.tv/live/master.m3u8",
                type = SourceType.M3U,
                status = HealthStatus.OK,
                channelCount = 42,
                lastCheckedEpochMs = now - TimeUnit.MINUTES.toMillis(8),
                lastLatencyMs = 148L,
                etag = "\"v82-f10c\"",
                cacheHit304 = true
            ),
            StreamSource(
                id = 2L,
                name = "Regional XMLTV Guide",
                url = "https://epg.example-apac.net/guide-full.xml",
                type = SourceType.XMLTV,
                status = HealthStatus.WARNING,
                channelCount = 118,
                lastCheckedEpochMs = now - TimeUnit.MINUTES.toMillis(24),
                lastLatencyMs = 1420L,
                etag = "\"epg-20261230\"",
                cacheHit304 = false
            ),
            StreamSource(
                id = 3L,
                name = "Backup Edge Relay",
                url = "https://relay-02.backup-stream.org/edge.m3u",
                type = SourceType.M3U,
                status = HealthStatus.DEAD,
                channelCount = 16,
                lastCheckedEpochMs = now - TimeUnit.MINUTES.toMillis(41),
                lastLatencyMs = 6000L,
                etag = null,
                cacheHit304 = false
            )
        )
    )

    private val _epgPrograms = MutableStateFlow(
        listOf(
            EpgProgram(
                id = 101L,
                sourceId = 1L,
                channelId = "vtv1.hd",
                channelName = "VTV1 HD",
                streamUrl = "https://cdn.example-vn.tv/live/vtv1.m3u8",
                title = "Thời sự Sáng",
                category = "Tin tức",
                rawStartTimestamp = "20261230010000 +0000",
                rawStopTimestamp = "20261230020000 +0000",
                startEpochMs = now - TimeUnit.MINUTES.toMillis(20),
                stopEpochMs = now + TimeUnit.MINUTES.toMillis(40),
                sourceStatus = HealthStatus.OK,
                codec = "H.264 / AAC",
                container = "HLS"
            ),
            EpgProgram(
                id = 102L,
                sourceId = 2L,
                channelId = "nhk.world",
                channelName = "NHK World",
                streamUrl = "https://epg.example-apac.net/live/nhk.m3u8",
                title = "Asia 24",
                category = "Thời sự",
                rawStartTimestamp = "20261230100000 +0900",
                rawStopTimestamp = "20261230110000 +0900",
                startEpochMs = now + TimeUnit.MINUTES.toMillis(30),
                stopEpochMs = now + TimeUnit.MINUTES.toMillis(90),
                sourceStatus = HealthStatus.WARNING,
                codec = "H.265 / AAC",
                container = "HLS"
            )
        )
    )

    private val _healthLogs = MutableStateFlow(
        listOf(
            HealthCheckRecord(
                id = 1L,
                sourceId = 1L,
                sourceName = "VN Broadcast HLS",
                channelId = "vtv1.hd",
                channelName = "VTV1 HD",
                streamUrl = "https://cdn.example-vn.tv/live/vtv1.m3u8",
                httpMethod = "GET+Range",
                httpStatus = 206,
                latencyMs = 148L,
                estimatedBitrateKbps = 4_850L,
                bytesRead = 131_072L,
                retryCount = 0,
                errorCategory = ErrorCategory.NONE,
                errorDetail = null,
                status = HealthStatus.OK,
                checkedAtEpochMs = now - TimeUnit.MINUTES.toMillis(8)
            ),
            HealthCheckRecord(
                id = 2L,
                sourceId = 2L,
                sourceName = "Regional XMLTV Guide",
                channelId = "nhk.world",
                channelName = "NHK World",
                streamUrl = "https://epg.example-apac.net/guide-full.xml",
                httpMethod = "GET+Range",
                httpStatus = 200,
                latencyMs = 1_420L,
                estimatedBitrateKbps = 740L,
                bytesRead = 65_536L,
                retryCount = 1,
                errorCategory = ErrorCategory.NONE,
                errorDetail = "Slow TTFB",
                status = HealthStatus.WARNING,
                checkedAtEpochMs = now - TimeUnit.MINUTES.toMillis(24)
            ),
            HealthCheckRecord(
                id = 3L,
                sourceId = 3L,
                sourceName = "Backup Edge Relay",
                channelId = "edge.02",
                channelName = "Edge Relay 02",
                streamUrl = "https://relay-02.backup-stream.org/edge.m3u",
                httpMethod = "HEAD",
                httpStatus = null,
                latencyMs = 6_000L,
                estimatedBitrateKbps = null,
                bytesRead = 0L,
                retryCount = 2,
                errorCategory = ErrorCategory.TIMEOUT,
                errorDetail = "SocketTimeoutException after 6000ms",
                status = HealthStatus.DEAD,
                checkedAtEpochMs = now - TimeUnit.MINUTES.toMillis(41)
            )
        )
    )

    override val sources: Flow<List<StreamSource>> = _sources.asStateFlow()
    override val epgPrograms: Flow<List<EpgProgram>> = _epgPrograms.asStateFlow()
    override val healthLogs: Flow<List<HealthCheckRecord>> = _healthLogs.asStateFlow()

    override suspend fun upsertSource(name: String, url: String, type: String) {
        val nextId = (_sources.value.maxOfOrNull { it.id } ?: 0L) + 1L
        val parsedType = if (type.equals("XMLTV", true)) SourceType.XMLTV else SourceType.M3U
        _sources.update {
            listOf(
                StreamSource(
                    id = nextId,
                    name = name,
                    url = url,
                    type = parsedType,
                    status = HealthStatus.OK,
                    channelCount = 0,
                    lastCheckedEpochMs = System.currentTimeMillis(),
                    lastLatencyMs = null
                )
            ) + it
        }
    }

    override suspend fun probeSourceNow(sourceId: Long) {
        delay(650) // Mô phỏng RTT ngắn, có thể bị cancel khi rời màn hình
        val checkedAt = System.currentTimeMillis()
        _sources.update { list ->
            list.map { src ->
                if (src.id != sourceId) src
                else src.copy(
                    status = if (src.status == HealthStatus.DEAD) HealthStatus.WARNING else HealthStatus.OK,
                    lastCheckedEpochMs = checkedAt,
                    lastLatencyMs = 132L
                )
            }
        }
    }

    override suspend fun purgeLogsOlderThanDays(days: Int): Int {
        val cutoff = System.currentTimeMillis() - TimeUnit.DAYS.toMillis(days.toLong())
        var removed = 0
        _healthLogs.update { list ->
            val kept = list.filter { it.checkedAtEpochMs >= cutoff }
            removed = list.size - kept.size
            kept
        }
        return removed
    }
}
