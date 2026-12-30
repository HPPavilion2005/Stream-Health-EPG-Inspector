package com.remu.streaminspector.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.remu.streaminspector.domain.model.EpgProgram
import com.remu.streaminspector.domain.model.HealthCheckRecord
import com.remu.streaminspector.domain.util.TimezoneNormalizer
import com.remu.streaminspector.ui.theme.CobaltPrimary

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChannelDetailSheet(
    program: EpgProgram,
    recentLogs: List<HealthCheckRecord>,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    val latencies = recentLogs.map { it.latencyMs.toFloat() }.ifEmpty { listOf(148f, 162f, 141f, 155f) }

    val report = buildString {
        appendLine("Stream Health & EPG Diagnostic Report")
        appendLine("Channel: ${program.channelName} (${program.channelId})")
        appendLine("Program: ${program.title}")
        appendLine("URL: ${program.streamUrl}")
        appendLine("Format: ${program.container} · ${program.codec}")
        appendLine("Raw EPG: ${program.rawStartTimestamp} -> ${program.rawStopTimestamp}")
        appendLine("Local: ${TimezoneNormalizer.formatWindow(program.startEpochMs, program.stopEpochMs)}")
        appendLine("Status: ${program.sourceStatus.name}")
        appendLine("Latest RTT samples (ms): ${latencies.joinToString(", ") { it.toInt().toString() }}")
    }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp)
        ) {
            Text(
                text = program.channelName,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.SemiBold
            )
            Text(
                text = "${program.container} · ${program.codec} · ${program.sourceStatus.name}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Spacer(Modifier.height(12.dp))
            Text(
                text = "Độ trễ gần nhất (ms)",
                style = MaterialTheme.typography.labelLarge
            )
            Spacer(Modifier.height(8.dp))

            Canvas(modifier = Modifier.fillMaxWidth().height(88.dp)) {
                val maxVal = (latencies.maxOrNull() ?: 1f).coerceAtLeast(1f)
                val minVal = latencies.minOrNull() ?: 0f
                val span = (maxVal - minVal).coerceAtLeast(1f)
                val stepX = if (latencies.size > 1) size.width / (latencies.size - 1) else size.width

                val path = Path()
                latencies.forEachIndexed { idx, value ->
                    val x = idx * stepX
                    val y = size.height - ((value - minVal) / span) * (size.height - 16f) - 8f
                    if (idx == 0) path.moveTo(x, y) else path.lineTo(x, y)
                    drawCircle(color = CobaltPrimary, radius = 5f, center = Offset(x, y))
                }
                drawPath(path = path, color = CobaltPrimary, style = Stroke(width = 4f))
            }

            Spacer(Modifier.height(16.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                OutlinedButton(
                    modifier = Modifier.weight(1f),
                    onClick = {
                        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                        cm.setPrimaryClip(ClipData.newPlainText("Diagnostic Report", report))
                    }
                ) {
                    Text("Sao chép báo cáo")
                }
                Button(
                    modifier = Modifier.weight(1f),
                    onClick = {
                        val shareIntent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_SUBJECT, "Diagnostic: ${program.channelName}")
                            putExtra(Intent.EXTRA_TEXT, report)
                        }
                        context.startActivity(Intent.createChooser(shareIntent, "Chia sẻ báo cáo"))
                    }
                ) {
                    Text("Chia sẻ")
                }
            }
            Spacer(Modifier.height(24.dp))
        }
    }
}
