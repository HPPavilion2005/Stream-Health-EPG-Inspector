package com.remu.streaminspector.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val CobaltPrimary = Color(0xFF1D4ED8)
val OkGreen = Color(0xFF15803D)
val WarnAmber = Color(0xFFB45309)
val DeadRed = Color(0xFFB91C1C)

private val InspectorLightColors = lightColorScheme(
    primary = CobaltPrimary,
    onPrimary = Color.White,
    surface = Color.White,
    background = Color(0xFFF6F8FA),
    onSurface = Color(0xFF0F172A),
    onSurfaceVariant = Color(0xFF475569),
    outlineVariant = Color(0xFFE2E8F0)
)

@Composable
fun StreamInspectorTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = InspectorLightColors,
        content = content
    )
}
