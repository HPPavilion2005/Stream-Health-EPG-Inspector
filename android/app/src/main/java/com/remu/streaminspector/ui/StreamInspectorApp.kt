package com.remu.streaminspector.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.EventNote
import androidx.compose.material.icons.outlined.HealthAndSafety
import androidx.compose.material.icons.outlined.RssFeed
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.remu.streaminspector.domain.model.EpgProgram
import com.remu.streaminspector.domain.repository.InspectorRepository
import com.remu.streaminspector.ui.screens.ChannelDetailSheet
import com.remu.streaminspector.ui.screens.EpgScreen
import com.remu.streaminspector.ui.screens.HealthLogScreen
import com.remu.streaminspector.ui.screens.SourcesScreen
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

enum class InspectorTab(val label: String) {
    SOURCES("Nguồn"),
    EPG("EPG"),
    LOGS("Nhật ký")
}

@Composable
fun StreamInspectorApp(repository: InspectorRepository) {
    var currentTab by remember { mutableStateOf(InspectorTab.SOURCES) }
    var selectedProgram by remember { mutableStateOf<EpgProgram?>(null) }

    val sources by repository.sources.collectAsState(initial = emptyList())
    val programs by repository.epgPrograms.collectAsState(initial = emptyList())
    val logs by repository.healthLogs.collectAsState(initial = emptyList())

    val scope = rememberCoroutineScope()
    var activeProbeJob by remember { mutableStateOf<Job?>(null) }

    // Hủy probe đang chạy ngay lập tức khi app chuyển vào nền (ON_STOP)
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_STOP) {
                activeProbeJob?.cancel()
                activeProbeJob = null
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            activeProbeJob?.cancel()
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    Scaffold(
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = currentTab == InspectorTab.SOURCES,
                    onClick = { currentTab = InspectorTab.SOURCES },
                    icon = { Icon(Icons.Outlined.RssFeed, contentDescription = null) },
                    label = { Text(InspectorTab.SOURCES.label) }
                )
                NavigationBarItem(
                    selected = currentTab == InspectorTab.EPG,
                    onClick = { currentTab = InspectorTab.EPG },
                    icon = { Icon(Icons.Outlined.EventNote, contentDescription = null) },
                    label = { Text(InspectorTab.EPG.label) }
                )
                NavigationBarItem(
                    selected = currentTab == InspectorTab.LOGS,
                    onClick = { currentTab = InspectorTab.LOGS },
                    icon = { Icon(Icons.Outlined.HealthAndSafety, contentDescription = null) },
                    label = { Text(InspectorTab.LOGS.label) }
                )
            }
        }
    ) { innerPadding ->
        Box(modifier = Modifier.padding(innerPadding)) {
            when (currentTab) {
                InspectorTab.SOURCES -> SourcesScreen(
                    sources = sources,
                    onAddSource = { name, url, type ->
                        scope.launch { repository.upsertSource(name, url, type) }
                    },
                    onProbeSource = { sourceId ->
                        activeProbeJob?.cancel()
                        activeProbeJob = scope.launch {
                            repository.probeSourceNow(sourceId)
                        }
                    }
                )

                InspectorTab.EPG -> EpgScreen(
                    programs = programs,
                    onProgramClick = { selectedProgram = it }
                )

                InspectorTab.LOGS -> HealthLogScreen(
                    logs = logs,
                    onPurgeOld = { days ->
                        scope.launch { repository.purgeLogsOlderThanDays(days) }
                    }
                )
            }
        }

        selectedProgram?.let { program ->
            val channelLogs = logs.filter { it.channelId == program.channelId }
            ChannelDetailSheet(
                program = program,
                recentLogs = channelLogs,
                onDismiss = { selectedProgram = null }
            )
        }
    }
}
