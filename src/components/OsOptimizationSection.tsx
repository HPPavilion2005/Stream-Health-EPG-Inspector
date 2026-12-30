export function OsOptimizationSection() {
  const pillars = [
    {
      index: '01',
      title: 'Pin & Doze Mode',
      summary:
        'Tránh đánh thức CPU ngoài khung bảo trì của Android và tuyệt đối không giữ WakeLock thủ công.',
      points: [
        'PeriodicWorkRequest qua WorkManager với Constraints(CONNECTED, requiresBatteryNotLow = true) và flex interval 30 phút.',
        'Không dùng AlarmManager hay Foreground Service chạy liên tục cho việc quét sức khỏe định kỳ.',
        'LifecycleEventObserver hủy Job coroutine probe và OkHttp Call ngay khi ON_STOP / onDispose.',
      ],
      metric: '0 WakeLock · Flex 30 phút',
    },
    {
      index: '02',
      title: 'RAM & Vòng đời tài nguyên',
      summary:
        'Xử lý danh sách kênh lớn và file XMLTV hàng chục MB mà không làm đỉnh bộ nhớ tăng vọt.',
      points: [
        'StreamingPlaylistParser dùng BufferedReader.lineSequence(), không gọi readText() nạp cả file.',
        'StreamingEpgParser dùng XmlPullParser (event-based) gom batch 100 bản ghi đẩy thẳng vào Room.',
        'OkHttp Dispatcher giới hạn maxRequests = 4, maxRequestsPerHost = 2; Singleton DB dùng applicationContext.',
      ],
      metric: 'Batch 100 · Max 4 socket',
    },
    {
      index: '03',
      title: 'Mạng, Băng thông & Radio',
      summary:
        'Giảm thiểu byte truyền tải và tần suất bật radio di động khi kiểm tra luồng và làm mới EPG.',
      points: [
        'Thử HEAD trước, chỉ dùng GET kèm Range: bytes=0-131071 (128 KB) khi cần ước lượng bitrate rồi đóng stream ngay.',
        'ConditionalEpgClient lưu ETag / Last-Modified và bật OkHttp disk cache 20 MB để hưởng lợi HTTP 304.',
        'Retry có exponential backoff + jitter; Room TTL index checkedAtEpochMs tự dọn log quá 7 ngày.',
      ],
      metric: 'Cap 128 KB · TTL 7 ngày',
    },
  ];

  return (
    <section id="optimizations" className="scroll-mt-20 border-t border-slate-200 bg-[#F6F8FA] py-16">
      <div className="mx-auto max-w-[1200px] px-6">
        <p className="text-xs font-medium text-[#1D4ED8]">
          Thiết kế hướng hệ điều hành Android
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
          Tối ưu pin, RAM và băng thông mạng
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          Ba nhóm cơ chế kỹ thuật đã được triển khai trực tiếp trong mã nguồn khởi đầu thay vì để lại ghi chú TODO.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {pillars.map((pillar) => (
            <div
              key={pillar.index}
              className="flex flex-col border-t border-slate-300 pt-5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {pillar.index}. {pillar.title}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {pillar.summary}
              </p>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-700">
                {pillar.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-5 font-mono text-xs tabular-nums text-slate-500">
                {pillar.metric}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
