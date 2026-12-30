package com.remu.streaminspector.domain.model

enum class SourceType { M3U, XMLTV }

enum class HealthStatus { OK, WARNING, DEAD }

enum class ErrorCategory {
    NONE,
    DNS_NETWORK,
    TIMEOUT,
    HTTP_4XX,
    HTTP_5XX,
    TLS_ERROR,
    PARSE_ERROR,
    CANCELLED
}

data class StreamSource(
    val id: Long,
    val name: String,
    val url: String,
    val type: SourceType,
    val status: HealthStatus,
    val channelCount: Int,
    val lastCheckedEpochMs: Long,
    val lastLatencyMs: Long?,
    val etag: String? = null,
    val lastModified: String? = null,
    val cacheHit304: Boolean = false,
    val sampleChannelId: String = ""
)

data class EpgProgram(
    val id: Long,
    val sourceId: Long,
    val channelId: String,
    val channelName: String,
    val streamUrl: String,
    val title: String,
    val category: String,
    val rawStartTimestamp: String,
    val rawStopTimestamp: String,
    val startEpochMs: Long,
    val stopEpochMs: Long,
    val sourceStatus: HealthStatus,
    val codec: String,
    val container: String
)

data class HealthCheckRecord(
    val id: Long,
    val sourceId: Long,
    val sourceName: String,
    val channelId: String,
    val channelName: String,
    val streamUrl: String,
    val httpMethod: String,
    val httpStatus: Int?,
    val latencyMs: Long,
    val estimatedBitrateKbps: Long?,
    val bytesRead: Long,
    val retryCount: Int,
    val errorCategory: ErrorCategory,
    val errorDetail: String?,
    val status: HealthStatus,
    val checkedAtEpochMs: Long,
    val fromCache304: Boolean = false
)

data class ProbeResult(
    val url: String,
    val methodUsed: String,
    val httpStatus: Int?,
    val latencyMs: Long,
    val dnsMs: Long?,
    val tlsMs: Long?,
    val ttfbMs: Long?,
    val bytesRead: Long,
    val estimatedBitrateKbps: Long?,
    val retryCount: Int,
    val status: HealthStatus,
    val errorCategory: ErrorCategory,
    val errorDetail: String? = null,
    val etag: String? = null,
    val lastModified: String? = null,
    val fromCache304: Boolean = false
)
