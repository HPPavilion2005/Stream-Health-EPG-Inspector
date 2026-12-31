# Stream Health & EPG Inspector

Ứng dụng Android gọn nhẹ xây dựng bằng **Kotlin**, **Jetpack Compose (Material 3)** và kiến trúc **Clean Architecture + MVVM** giúp theo dõi tình trạng luồng phát (M3U/HLS/DASH), chuẩn hóa lịch phát sóng (EPG/XMLTV) về múi giờ cục bộ và ghi nhận nhật ký chẩn đoán với mức tiêu thụ pin, RAM và băng thông tối thiểu.

- **Tác giả:** Remu
- **Kiến trúc:** Clean Architecture + MVVM (`ui` / `domain` / `data` / `worker`)
- **Nền tảng:** Android 8.0+ (`minSdk 26`, `targetSdk 35`) — dùng `java.time` gốc, không cần backport nặng nề
- **UI Toolkit:** Jetpack Compose + Material 3

---

## Mục tiêu MVP

1. **Sources (Nguồn):** Danh sách playlist/EPG, thêm/sửa nguồn, trạng thái tổng quan (`OK` / `Warning` / `Dead`), nút **Kiểm tra ngay** theo từng nguồn.
2. **EPG (Lịch phát sóng):** Hiển thị chương trình theo kênh, tự động chuẩn hóa múi giờ về local device timezone (hỗ trợ offset & DST), tìm kiếm, lọc theo khung giờ và trạng thái nguồn.
3. **Health Log (Nhật ký sức khỏe):** Lịch sử probe (HTTP status, RTT/latency, ước lượng bitrate, bytes đã đọc, phân loại lỗi DNS/Network, Timeout, HTTP 4xx/5xx, TLS, Parse Error), bộ lọc mức độ và nút xóa log cũ theo TTL.
4. **Chi tiết kênh/luồng:** Thông số kỹ thuật, biểu đồ độ trễ (Canvas sparkline) gần nhất và nút sao chép / chia sẻ báo cáo chẩn đoán qua `Intent.ACTION_SEND`.

---

## Cây thư mục dự án (`android/`)

```text
android/
├── build.gradle.kts
├── gradle.properties
├── settings.gradle.kts
├── gradle/
│   ├── libs.versions.toml
│   └── wrapper/
│       └── gradle-wrapper.properties
└── app/
    ├── build.gradle.kts
    └── src/main/
        ├── AndroidManifest.xml
        └── java/com/remu/streaminspector/
            ├── StreamInspectorApplication.kt
            ├── MainActivity.kt
            ├── domain/
            │   ├── model/
            │   │   └── Models.kt
            │   ├── repository/
            │   │   └── InspectorRepository.kt
            │   └── util/
            │       └── TimezoneNormalizer.kt
            ├── data/
            │   ├── local/
            │   │   ├── StreamInspectorDatabase.kt
            │   │   ├── entity/
            │   │   │   ├── SourceEntity.kt
            │   │   │   ├── EpgProgramEntity.kt
            │   │   │   └── HealthCheckEntity.kt
            │   │   └── dao/
            │   │       ├── SourceDao.kt
            │   │       ├── EpgProgramDao.kt
            │   │       └── HealthCheckDao.kt
            │   ├── network/
            │   │   ├── NetworkClientFactory.kt
            │   │   ├── StreamProber.kt
            │   │   └── ConditionalEpgClient.kt
            │   ├── parser/
            │   │   ├── StreamingPlaylistParser.kt
            │   │   └── StreamingEpgParser.kt
            │   └── repository/
            │       └── FakeInspectorRepository.kt
            ├── worker/
            │   ├── ProbeWorker.kt
            │   ├── LogRetentionWorker.kt
            │   └── WorkScheduler.kt
            └── ui/
                ├── StreamInspectorApp.kt
                ├── theme/
                │   └── Theme.kt
                └── screens/
                    ├── SourcesScreen.kt
                    ├── EpgScreen.kt
                    ├── HealthLogScreen.kt
                    └── ChannelDetailSheet.kt
```

---

## Tối ưu hệ điều hành đã áp dụng

### 1. Pin & Doze Mode
- **WorkManager thay vì `AlarmManager` / Foreground Service:** Mọi tác vụ quét định kỳ và dọn log đều đi qua `PeriodicWorkRequest` với `Constraints(requiredNetworkType = CONNECTED, requiresBatteryNotLow = true)`.
- **Không giữ `WakeLock` thủ công:** WorkManager tự quản lý scheduling trong maintenance window của Android Doze Mode.
- **Hủy probe gắn vòng đời (`Lifecycle`):** Trong UI, coroutine probe chạy dưới `viewLifecycleOwner` / `DisposableEffect` + `Job.cancel()` ngay khi rời màn hình hoặc `ON_STOP`.

### 2. RAM & Vòng đời
- **Streaming / Incremental Parse:** `StreamingPlaylistParser` dùng `BufferedReader.lineSequence()` và `StreamingEpgParser` dùng `XmlPullParser` theo sự kiện (`START_TAG`/`END_TAG`) rồi flush theo batch vào Room — không nạp toàn bộ DOM/chuỗi file lớn vào bộ nhớ.
- **Giới hạn đồng thời OkHttp:** `Dispatcher` giới hạn `maxRequests = 4` và `maxRequestsPerHost = 2` để tránh tạo ồ ạt socket/buffer.
- **Không leak `Context` / Player:** Không giữ `Activity` reference trong Repository/Worker; preview nhẹ (nếu gắn ExoPlayer/Media3) chỉ tạo khi người dùng chủ động nhấn và `release()` ngay trong `onDispose` / `onStop`.

### 3. Mạng, Băng thông & Radio
- **Probe giới hạn byte:** Gửi `HEAD` trước để kiểm tra khả dụng, nếu cần ước lượng tốc độ thì gửi `GET` kèm header `Range: bytes=0-131071` (tối đa 128 KB) và chủ động đóng `ResponseBody` sau khi đủ byte đo.
- **HTTP Conditional Request & Cache:** `ConditionalEpgClient` bật OkHttp disk cache (20 MB) và gửi `If-None-Match` (`ETag`) / `If-Modified-Since`. Khi server trả `304 Not Modified`, ứng dụng bỏ qua bước tải & parse lại XML.
- **Retry có Exponential Backoff + Jitter:** Tránh thundering herd và tránh spam wakeup radio khi server chập chờn.
- **Room TTL Retention:** `HealthCheckDao.deleteOlderThan(cutoffMs)` chạy định kỳ mỗi 24 giờ và có thể gọi thủ công từ màn hình **Health Log**.

---

## Cách mở và chạy

1. Mở thư mục `android/` bằng **Android Studio** (Ladybug trở lên).
2. Dự án đã ghim sẵn **Gradle 8.13** (`gradle/wrapper/gradle-wrapper.properties`) để tương thích ổn định với **AGP 8.13.2** (tránh lỗi `InternalProblems` trên Gradle 9.6.0).
3. Đồng bộ Gradle (`Sync Project with Gradle Files`).
4. Chọn máy ảo hoặc thiết bị Android 8.0+ (API 26+) và nhấn **Run**.
5. Bản MVP đi kèm `FakeInspectorRepository` với dữ liệu mẫu để trải nghiệm ngay 3 màn hình **Sources**, **EPG** và **Health Log**; sau đó có thể gắn trực tiếp `StreamInspectorDatabase`, `StreamProber` và `ConditionalEpgClient` vào `RoomInspectorRepository`.

> **Lưu ý nếu Android Studio báo lỗi Gradle 9.6.0 (`agp_8x_incompatible`):**
> Gradle 9.6 đã gỡ API nội bộ mà AGP 8.x sử dụng. Hãy mở **Settings → Build, Execution, Deployment → Build Tools → Gradle**, chọn **Gradle JDK 17+** và **Use Gradle from: `'gradle-wrapper.properties' file`** (hoặc chạy `gradlew wrapper --gradle-version=8.13`).

---

## Giấy phép

Phát hành bởi **Remu** — Apache License 2.0 (tự do học tập, tùy biến và mở rộng).
