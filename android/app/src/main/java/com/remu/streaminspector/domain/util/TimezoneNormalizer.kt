package com.remu.streaminspector.domain.util

import java.time.Instant
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.format.DateTimeParseException

/**
 * Chuẩn hóa timestamp XMLTV (ví dụ: "20261230143000 +0000" hoặc "20261230093000 -0500")
 * về múi giờ cục bộ của thiết bị với xử lý offset và chuyển mùa (DST) tường minh.
 */
object TimezoneNormalizer {

    private val XMLTV_WITH_OFFSET: DateTimeFormatter =
        DateTimeFormatter.ofPattern("yyyyMMddHHmmss Z")

    private val XMLTV_COMPACT_LOCAL: DateTimeFormatter =
        DateTimeFormatter.ofPattern("yyyyMMddHHmmss")

    private val TIME_LABEL_FORMAT: DateTimeFormatter =
        DateTimeFormatter.ofPattern("HH:mm")

    private val DATE_TIME_OFFSET_FORMAT: DateTimeFormatter =
        DateTimeFormatter.ofPattern("dd/MM HH:mm (XXX)")

    /**
     * Phân tích chuỗi XMLTV về [Instant] tuyệt đối (UTC epoch).
     * Nếu nguồn thiếu offset, mặc định coi là UTC thay vì dùng múi giờ máy
     * để tránh sai lệch khi người dùng chuyển vùng hoặc qua ngày đổi giờ DST.
     */
    fun parseXmltvToInstant(rawTimestamp: String): Instant {
        val cleaned = rawTimestamp.trim()
        return try {
            OffsetDateTime.parse(cleaned, XMLTV_WITH_OFFSET).toInstant()
        } catch (_: DateTimeParseException) {
            try {
                // Hỗ trợ ISO-8601 dự phòng (một số provider JSON/EPG)
                OffsetDateTime.parse(cleaned).toInstant()
            } catch (_: DateTimeParseException) {
                val localDateTime = java.time.LocalDateTime.parse(
                    cleaned.take(14),
                    XMLTV_COMPACT_LOCAL
                )
                localDateTime.atZone(ZoneId.of("UTC")).toInstant()
            }
        }
    }

    /**
     * Chuyển epoch millis sang [ZonedDateTime] theo [targetZone].
     * Tự động tính đúng DST transition nhờ IANA tzdb tích hợp trong Android 8.0+.
     */
    fun toLocalZoned(epochMs: Long, targetZone: ZoneId = ZoneId.systemDefault()): ZonedDateTime {
        return Instant.ofEpochMilli(epochMs).atZone(targetZone)
    }

    fun formatWindow(
        startEpochMs: Long,
        stopEpochMs: Long,
        targetZone: ZoneId = ZoneId.systemDefault()
    ): String {
        val start = toLocalZoned(startEpochMs, targetZone)
        val stop = toLocalZoned(stopEpochMs, targetZone)
        val dstFlag = if (targetZone.rules.isDaylightSavings(start.toInstant())) "DST" else ""
        val offset = start.offset.id.let { if (it == "Z") "UTC+00:00" else "UTC$it" }
        val range = "${start.format(TIME_LABEL_FORMAT)}–${stop.format(TIME_LABEL_FORMAT)}"
        return if (dstFlag.isNotEmpty()) "$range · $offset ($dstFlag)" else "$range · $offset"
    }

    fun formatFullWithOffset(
        epochMs: Long,
        targetZone: ZoneId = ZoneId.systemDefault()
    ): String = toLocalZoned(epochMs, targetZone).format(DATE_TIME_OFFSET_FORMAT)
}
