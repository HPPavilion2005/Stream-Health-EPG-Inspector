package com.remu.streaminspector.data.parser

import android.util.Xml
import com.remu.streaminspector.data.local.entity.EpgProgramEntity
import com.remu.streaminspector.domain.util.TimezoneNormalizer
import org.xmlpull.v1.XmlPullParser
import java.io.InputStream

/**
 * Streaming XMLTV parser dùng XmlPullParser (event-based).
 * Gom theo batch (mặc định 100 chương trình) rồi đẩy xuống Room để giữ RAM phẳng.
 */
object StreamingEpgParser {

    suspend fun parseInBatches(
        inputStream: InputStream,
        sourceId: Long,
        batchSize: Int = 100,
        onBatch: suspend (List<EpgProgramEntity>) -> Unit
    ): Int {
        val parser = Xml.newPullParser().apply {
            setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
            setInput(inputStream, Charsets.UTF_8.name())
        }

        val buffer = ArrayList<EpgProgramEntity>(batchSize)
        var totalParsed = 0

        var inProgramme = false
        var channelId = ""
        var rawStart = ""
        var rawStop = ""
        var title = ""
        var category = "General"
        var currentTag = ""

        var eventType = parser.eventType
        while (eventType != XmlPullParser.END_DOCUMENT) {
            when (eventType) {
                XmlPullParser.START_TAG -> {
                    currentTag = parser.name
                    if (currentTag == "programme") {
                        inProgramme = true
                        channelId = parser.getAttributeValue(null, "channel").orEmpty()
                        rawStart = parser.getAttributeValue(null, "start").orEmpty()
                        rawStop = parser.getAttributeValue(null, "stop").orEmpty()
                        title = ""
                        category = "General"
                    }
                }

                XmlPullParser.TEXT -> {
                    if (inProgramme) {
                        val text = parser.text?.trim().orEmpty()
                        if (text.isNotEmpty()) {
                            when (currentTag) {
                                "title" -> title = text
                                "category" -> category = text
                            }
                        }
                    }
                }

                XmlPullParser.END_TAG -> {
                    if (parser.name == "programme" && inProgramme) {
                        if (channelId.isNotEmpty() && rawStart.isNotEmpty() && rawStop.isNotEmpty()) {
                            val startMs = TimezoneNormalizer.parseXmltvToInstant(rawStart).toEpochMilli()
                            val stopMs = TimezoneNormalizer.parseXmltvToInstant(rawStop).toEpochMilli()
                            buffer.add(
                                EpgProgramEntity(
                                    sourceId = sourceId,
                                    channelId = channelId,
                                    channelName = channelId,
                                    streamUrl = "",
                                    title = title.ifBlank { "Untitled Program" },
                                    category = category,
                                    rawStartTimestamp = rawStart,
                                    rawStopTimestamp = rawStop,
                                    startEpochMs = startMs,
                                    stopEpochMs = stopMs
                                )
                            )
                            totalParsed++

                            if (buffer.size >= batchSize) {
                                onBatch(buffer.toList())
                                buffer.clear()
                            }
                        }
                        inProgramme = false
                    }
                    currentTag = ""
                }
            }
            eventType = parser.next()
        }

        if (buffer.isNotEmpty()) {
            onBatch(buffer.toList())
            buffer.clear()
        }

        return totalParsed
    }
}
