package com.remu.streaminspector.ui.screens

import androidx.compose.foundation.clickable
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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.remu.streaminspector.domain.model.EpgProgram
import com.remu.streaminspector.domain.model.HealthStatus
import com.remu.streaminspector.domain.util.TimezoneNormalizer
import java.time.ZoneId

@Composable
fun EpgScreen(
    programs: List<EpgProgram>,
    onProgramClick: (EpgProgram) -> Unit
) {
    var query by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf<HealthStatus?>(null) }
    val localZone = remember { ZoneId.systemDefault() }

    val filtered = remember(programs, query, statusFilter) {
        programs.filter { item ->
            val matchQuery = query.isBlank() ||
                item.title.contains(query, ignoreCase = true) ||
                item.channelName.contains(query, ignoreCase = true)
            val matchStatus = statusFilter == null || item.sourceStatus == statusFilter
            matchQuery && matchStatus
        }
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Text(
            text = "Lịch phát sóng (EPG)",
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.SemiBold
        )
        Text(
            text = "Múi giờ cục bộ: ${localZone.id}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )

        Spacer(Modifier.height(10.dp))
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Tìm kênh hoặc chương trình...") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = statusFilter == null,
                onClick = { statusFilter = null },
                label = { Text("Tất cả") }
            )
            FilterChip(
                selected = statusFilter == HealthStatus.OK,
                onClick = { statusFilter = HealthStatus.OK },
                label = { Text("OK") }
            )
            FilterChip(
                selected = statusFilter == HealthStatus.WARNING,
                onClick = { statusFilter = HealthStatus.WARNING },
                label = { Text("Warning") }
            )
        }

        Spacer(Modifier.height(8.dp))
        HorizontalDivider()

        LazyColumn(modifier = Modifier.fillMaxSize()) {
            items(filtered, key = { it.id }) { item ->
                val windowText = TimezoneNormalizer.formatWindow(
                    startEpochMs = item.startEpochMs,
                    stopEpochMs = item.stopEpochMs,
                    targetZone = localZone
                )
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onProgramClick(item) }
                        .padding(vertical = 12.dp)
                ) {
                    Text(
                        text = "${item.channelName} · ${item.category} · ${item.sourceStatus.name}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = item.title,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Medium
                    )
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = windowText,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
                HorizontalDivider()
            }
        }
    }
}
