package com.remu.streaminspector

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.remu.streaminspector.data.repository.FakeInspectorRepository
import com.remu.streaminspector.ui.StreamInspectorApp
import com.remu.streaminspector.ui.theme.StreamInspectorTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val repository = FakeInspectorRepository()
        setContent {
            StreamInspectorTheme {
                StreamInspectorApp(repository = repository)
            }
        }
    }
}
