package com.remu.streaminspector.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.remu.streaminspector.domain.model.HealthCheckRecord
import com.remu.streaminspector.domain.model.HealthStatus
import com.remu.streaminspector.ui.theme.DeadRed
import com.remu.streaminspector.ui.theme.OkGreen
import com.remu.streaminspector.ui.theme.WarnAmber

@Composable
fun HealthLogScreen(
    logs: List<HealthCheckRecord>,
    onPurgeOld: (retentionDays: Int) -> Unit
) {
    var filter by remember { mutableStateOf<HealthStatus?>(null) }
    val visibleLogs = remember(logs, filter) {
        if (filter == null) logs else logs.filter { it.status == filter }
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Nhật ký sức khỏe",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.SemiBold
            )
            OutlinedButton(onClick = { onPurgeOld(7) }) {
                Text("Xóa log cũ")
            }
        }

        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = filter == null, onClick = { filter = null }, label = { Text("Tất cả") })
            FilterChip(selected = filter == HealthStatus.OK, onClick = { filter = HealthStatus.OK }, label = { Text("OK") })
            FilterChip(selected = filter == HealthStatus.WARNING, onClick = { filter = HealthStatus.WARNING }, label = { Text("Warning") })
            FilterChip(selected = filter == HealthStatus.DEAD, onClick = { filter = HealthStatus.DEAD }, label = { Text("Error") })
        }

        Spacer(Modifier.height(8.dp))
        HorizontalDivider()

        LazyColumn(modifier = Modifier.fillMaxSize()) {
            items(visibleLogs, key = { it.id }) { log ->
                val color = when (log.status) {
                    HealthStatus.OK -> OkGreen
                    HealthStatus.WARNING -> WarnAmber
                    HealthStatus.DEAD -> DeadRed
                }
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = log.channelName,
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Medium
                        )
                        Text(
                            text = "${log.httpStatus ?: "ERR"} · ${log.status.name}",
                            style = MaterialTheme.typography.labelMedium,
                            color = color
                        )
                    }
                    Spacer(Modifier.height(2.dp))
                    val bitrate = log.estimatedBitrateKbps?.let { "${it} kbps" } ?: "—"
                    Text(
                        text = "${log.httpMethod} · ${log.latencyMs} ms · $bitrate · ${log.bytesRead / 1024} KB · retry ${log.retryCount}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    log.errorDetail?.let { detail ->
                        Text(
                            text = "${log.errorCategory.name}: $detail",
                            style = MaterialTheme.typography.bodySmall,
                            color = color
                        )
                    }
                }
                HorizontalDivider()
            }
        }
    }
}
