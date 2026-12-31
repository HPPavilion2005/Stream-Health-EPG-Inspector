export interface AndroidSourceFile {
  path: string;
  displayName: string;
  layer: 'root' | 'gradle' | 'domain' | 'data' | 'worker' | 'ui';
  language: 'kotlin' | 'toml' | 'xml' | 'markdown' | 'properties';
  summary: string;
  content: string;
}

const rawAndroidModules = import.meta.glob('/android/**/*.{kt,kts,toml,xml,properties}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const rawReadmeModules = import.meta.glob('/README.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function detectLayer(path: string): AndroidSourceFile['layer'] {
  if (path === '/README.md') return 'root';
  if (path.includes('/gradle/') || path.endsWith('.kts')) return 'gradle';
  if (path.includes('/domain/')) return 'domain';
  if (path.includes('/data/')) return 'data';
  if (path.includes('/worker/')) return 'worker';
  if (path.includes('/ui/') || path.endsWith('MainActivity.kt') || path.endsWith('Application.kt')) return 'ui';
  return 'root';
}

function detectLanguage(path: string): AndroidSourceFile['language'] {
  if (path.endsWith('.md')) return 'markdown';
  if (path.endsWith('.toml')) return 'toml';
  if (path.endsWith('.xml')) return 'xml';
  if (path.endsWith('.properties')) return 'properties';
  return 'kotlin';
}

const SUMMARIES: Record<string, string> = {
  'README.md': 'Giới thiệu dự án, cây thư mục, tối ưu OS và thông tin tác giả Remu.',
  'StreamProber.kt': 'Engine HEAD + GET Range 128KB, timeout, exponential backoff + jitter và hủy theo coroutine lifecycle.',
  'ConditionalEpgClient.kt': 'Tải EPG có điều kiện với ETag / If-Modified-Since và xử lý HTTP 304.',
  'NetworkClientFactory.kt': 'OkHttp Dispatcher giới hạn concurrency (max 4, per-host 2) và cache đĩa 20MB.',
  'TimezoneNormalizer.kt': 'Chuẩn hóa XMLTV timestamp về local timezone với xử lý offset và DST tường minh.',
  'StreamingPlaylistParser.kt': 'Đọc M3U theo từng dòng với BufferedReader, giữ RAM ổn định.',
  'StreamingEpgParser.kt': 'Parse XMLTV bằng XmlPullParser theo sự kiện và insert batch vào Room.',
  'StreamInspectorDatabase.kt': 'Cấu hình Room WAL mode, singleton dùng applicationContext và TTL mặc định.',
  'SourceEntity.kt': 'Bảng Room sources lưu URL duy nhất, trạng thái và metadata cache ETag.',
  'EpgProgramEntity.kt': 'Bảng Room epg_programs có foreign key CASCADE và index theo thời gian.',
  'HealthCheckEntity.kt': 'Bảng Room health_checks có index checkedAtEpochMs để dọn TTL nhanh.',
  'SourceDao.kt': 'DAO truy vấn và cập nhật metadata probe cho nguồn.',
  'EpgProgramDao.kt': 'DAO truy vấn chương trình theo khung giờ và batch insert.',
  'HealthCheckDao.kt': 'DAO lịch sử probe và query deleteOlderThan(cutoffMs).',
  'ProbeWorker.kt': 'CoroutineWorker quét nền tuân thủ Doze Mode và kiểm tra isStopped.',
  'LogRetentionWorker.kt': 'Worker dọn log quá hạn 7 ngày và EPG cũ.',
  'WorkScheduler.kt': 'Lên lịch WorkManager với Constraints CONNECTED + batteryNotLow và flex interval.',
  'SourcesScreen.kt': 'Màn hình Nguồn (OK/Warning/Dead, thêm nguồn, Kiểm tra ngay).',
  'EpgScreen.kt': 'Màn hình EPG chuẩn hóa múi giờ, tìm kiếm và lọc trạng thái.',
  'HealthLogScreen.kt': 'Màn hình Nhật ký sức khỏe, lọc mức độ và nút xóa log cũ.',
  'ChannelDetailSheet.kt': 'Bottom sheet chi tiết kênh, biểu đồ Canvas latency và chia sẻ/sao chép báo cáo.',
  'StreamInspectorApp.kt': 'Khung Bottom Navigation 3 màn hình và DisposableEffect hủy probe khi ON_STOP.',
  'FakeInspectorRepository.kt': 'Dữ liệu mẫu chạy ngay trong Android Studio trước khi nối Room.',
  'Models.kt': 'Các domain model và phân loại lỗi ErrorCategory.',
  'InspectorRepository.kt': 'Interface trừu tượng giữa UI/Domain và Data layer.',
  'Theme.kt': 'Bảng màu Material 3 sáng gọn nhẹ.',
  'MainActivity.kt': 'Entry point Compose Edge-to-Edge.',
  'StreamInspectorApplication.kt': 'Khởi tạo WorkManager định kỳ khi mở app.',
  'AndroidManifest.xml': 'Quyền tối thiểu INTERNET & ACCESS_NETWORK_STATE, không giữ WAKE_LOCK thủ công.',
  'libs.versions.toml': 'Quản lý phiên bản AGP 8.13.2, Compose, Room, WorkManager, OkHttp.',
  'gradle-wrapper.properties': 'Ghim Gradle 8.13 tương thích AGP 8.13.2 (tránh lỗi Gradle 9.6).',
  'gradle.properties': 'Cấu hình RAM Gradle (2GB), bật AndroidX và nonTransitiveRClass.',
  'build.gradle.kts': 'Cấu hình SDK 26..35, KSP Room và minify release.',
  'settings.gradle.kts': 'Cấu hình repository Gradle.',
};

const allEntries = { ...rawReadmeModules, ...rawAndroidModules };

const LAYER_ORDER: Record<AndroidSourceFile['layer'], number> = {
  root: 0,
  gradle: 1,
  domain: 2,
  data: 3,
  worker: 4,
  ui: 5,
};

export const ANDROID_FILES: AndroidSourceFile[] = Object.entries(allEntries)
  .map(([fullPath, content]) => {
    const cleanPath = fullPath.replace(/^\//, '');
    const displayName = cleanPath.split('/').pop() ?? cleanPath;
    return {
      path: cleanPath,
      displayName,
      layer: detectLayer(fullPath),
      language: detectLanguage(fullPath),
      summary: SUMMARIES[displayName] ?? 'Mã nguồn khởi đầu Android.',
      content,
    };
  })
  .sort((a, b) => {
    const layerDiff = LAYER_ORDER[a.layer] - LAYER_ORDER[b.layer];
    if (layerDiff !== 0) return layerDiff;
    return a.path.localeCompare(b.path);
  });

export const PROJECT_TREE_TEXT = `android/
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
            │   ├── model/Models.kt
            │   ├── repository/InspectorRepository.kt
            │   └── util/TimezoneNormalizer.kt
            ├── data/
            │   ├── local/
            │   │   ├── StreamInspectorDatabase.kt
            │   │   ├── entity/ (SourceEntity, EpgProgramEntity, HealthCheckEntity)
            │   │   └── dao/ (SourceDao, EpgProgramDao, HealthCheckDao)
            │   ├── network/ (NetworkClientFactory, StreamProber, ConditionalEpgClient)
            │   ├── parser/ (StreamingPlaylistParser, StreamingEpgParser)
            │   └── repository/FakeInspectorRepository.kt
            ├── worker/ (ProbeWorker, LogRetentionWorker, WorkScheduler)
            └── ui/
                ├── StreamInspectorApp.kt
                ├── theme/Theme.kt
                └── screens/ (SourcesScreen, EpgScreen, HealthLogScreen, ChannelDetailSheet)`;

export const README_CONTENT = rawReadmeModules['/README.md'] ?? '';
