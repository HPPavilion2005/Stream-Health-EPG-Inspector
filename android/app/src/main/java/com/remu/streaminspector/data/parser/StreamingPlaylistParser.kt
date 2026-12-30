package com.remu.streaminspector.data.parser

import java.io.BufferedReader
import java.io.InputStream
import java.io.InputStreamReader

data class ParsedChannel(
    val id: String,
    val name: String,
    val groupTitle: String,
    val streamUrl: String
)

/**
 * Streaming parser cho file M3U lớn: đọc từng dòng bằng BufferedReader,
 * không bao giờ gọi readText() nạp cả file vào RAM.
 */
object StreamingPlaylistParser {
    private val TVG_ID = Regex("""tvg-id="([^"]*)"""")
    private val GROUP_TITLE = Regex("""group-title="([^"]*)"""")

    fun parseStream(
        inputStream: InputStream,
        onChannel: (ParsedChannel) -> Unit
    ): Int {
        var count = 0
        var pendingMeta: String? = null

        BufferedReader(InputStreamReader(inputStream, Charsets.UTF_8), 8 * 1024).use { reader ->
            reader.lineSequence().forEach { rawLine ->
                val line = rawLine.trim()
                when {
                    line.startsWith("#EXTINF:") -> pendingMeta = line
                    line.isNotEmpty() && !line.startsWith("#") && pendingMeta != null -> {
                        val meta = pendingMeta!!
                        val tvgId = TVG_ID.find(meta)?.groupValues?.getOrNull(1)
                            ?.takeIf { it.isNotBlank() } ?: "ch_$count"
                        val group = GROUP_TITLE.find(meta)?.groupValues?.getOrNull(1)
                            ?.takeIf { it.isNotBlank() } ?: "General"
                        val name = meta.substringAfterLast(',', "Channel $count").trim()

                        onChannel(
                            ParsedChannel(
                                id = tvgId,
                                name = name,
                                groupTitle = group,
                                streamUrl = line
                            )
                        )
                        pendingMeta = null
                        count++
                    }
                }
            }
        }
        return count
    }
}
