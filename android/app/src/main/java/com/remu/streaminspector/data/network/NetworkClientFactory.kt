package com.remu.streaminspector.data.network

import android.content.Context
import okhttp3.Cache
import okhttp3.Dispatcher
import okhttp3.OkHttpClient
import java.io.File
import java.util.concurrent.TimeUnit

object NetworkClientFactory {
    private const val CACHE_SIZE_BYTES = 20L * 1024L * 1024L // 20 MB HTTP Cache

    fun create(context: Context): OkHttpClient {
        val dispatcher = Dispatcher().apply {
            // Giới hạn concurrency tránh bung socket/buffer và giảm tải radio
            maxRequests = 4
            maxRequestsPerHost = 2
        }

        val cacheDir = File(context.applicationContext.cacheDir, "http_epg_cache")

        return OkHttpClient.Builder()
            .dispatcher(dispatcher)
            .cache(Cache(cacheDir, CACHE_SIZE_BYTES))
            .connectTimeout(5, TimeUnit.SECONDS)
            .readTimeout(6, TimeUnit.SECONDS)
            .callTimeout(10, TimeUnit.SECONDS)
            .followRedirects(true)
            .retryOnConnectionFailure(false) // Tự kiểm soát retry bằng backoff + jitter
            .build()
    }
}
