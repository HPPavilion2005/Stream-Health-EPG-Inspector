import { BatteryLow, PauseCircle, PlayCircle, RotateCcw, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AndroidSimulator, AndroidTab } from './components/AndroidSimulator';
import { CodeExplorer } from './components/CodeExplorer';
import { OsOptimizationSection } from './components/OsOptimizationSection';
import { ReadmeViewer } from './components/ReadmeViewer';
import { README_CONTENT } from './data/androidFiles';
import {
  EpgProgram,
  ErrorCategory,
  HealthLog,
  HealthStatus,
  INITIAL_LOGS,
  INITIAL_PROGRAMS,
  INITIAL_SOURCES,
  ProbeTraceStep,
  SourceType,
  StreamSource,
} from './data/sampleData';

export default function App() {
  const [activeTab, setActiveTab] = useState<AndroidTab>('sources');
  const [sources, setSources] = useState<StreamSource[]>(INITIAL_SOURCES);
  const [programs] = useState<EpgProgram[]>(INITIAL_PROGRAMS);
  const [logs, setLogs] = useState<HealthLog[]>(INITIAL_LOGS);
  const [targetTimezone, setTargetTimezone] = useState<string>('Asia/Ho_Chi_Minh');

  const [probingSourceId, setProbingSourceId] = useState<number | null>(null);
  const [appInBackground, setAppInBackground] = useState(false);
  const [dozeMode, setDozeMode] = useState(false);
  const [httpCacheEnabled, setHttpCacheEnabled] = useState(true);

  const [traceTitle, setTraceTitle] = useState<string>('VN Broadcast HLS');
  const [traceSteps, setTraceSteps] = useState<ProbeTraceStep[]>([
    {
      id: 'init-1',
      stage: '1. HEAD check',
      detail: 'Kiểm tra khả dụng URL trước khi mở body (0 byte payload)',
      durationMs: 42,
      tone: 'ok',
    },
    {
      id: 'init-2',
      stage: '2. GET Range: bytes=0-131071',
      detail: 'Đọc tối đa 128 KB để ước lượng bitrate (~4,850 kbps), đóng stream ngay',
      durationMs: 106,
      tone: 'ok',
    },
    {
      id: 'init-3',
      stage: '3. Conditional cache',
      detail: 'Ghi nhận ETag "v82-f10c" cho lần đồng bộ EPG tiếp theo',
      durationMs: 0,
      tone: 'info',
    },
  ]);

  const timersRef = useRef<number[]>([]);

  const clearPendingTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearPendingTimers();
  }, []);

  const handleToggleBackground = () => {
    setAppInBackground((prev) => {
      const next = !prev;
      if (next && probingSourceId !== null) {
        clearPendingTimers();
        const target = sources.find((s) => s.id === probingSourceId);
        setProbingSourceId(null);
        setTraceTitle(`${target?.name ?? 'Probe'} (ON_STOP)`);
        setTraceSteps((steps) => [
          ...steps,
          {
            id: `cancel-${Date.now()}`,
            stage: 'Cancelled (ON_STOP)',
            detail: 'LifecycleEventObserver đã gọi activeProbeJob.cancel() & Call.cancel()',
            durationMs: 0,
            tone: 'warn',
          },
        ]);
      }
      return next;
    });
  };

  const handleAddOrEditSource = (input: {
    id?: number;
    name: string;
    url: string;
    type: SourceType;
  }) => {
    if (input.id) {
      setSources((prev) =>
        prev.map((s) =>
          s.id === input.id
            ? { ...s, name: input.name, url: input.url, type: input.type }
            : s
        )
      );
      return;
    }

    const nextId = Math.max(0, ...sources.map((s) => s.id)) + 1;
    const newSource: StreamSource = {
      id: nextId,
      name: input.name,
      url: input.url,
      type: input.type,
      status: 'OK',
      channelCount: 0,
      lastCheckedMs: Date.now(),
      lastLatencyMs: null,
      etag: null,
      lastModified: null,
      cacheHit304: false,
    };
    setSources((prev) => [newSource, ...prev]);
  };

  const handleProbeSource = (source: StreamSource) => {
    clearPendingTimers();
    if (appInBackground) {
      setAppInBackground(false);
    }

    setProbingSourceId(source.id);
    setTraceTitle(source.name);

    const isCacheHit = httpCacheEnabled && source.type === 'XMLTV' && Boolean(source.etag);
    const shouldRecoverDead = source.status === 'DEAD';

    setTraceSteps([
      {
        id: `t1-${Date.now()}`,
        stage: '1. Dispatcher enqueue',
        detail: `maxRequests=4, maxRequestsPerHost=2 · ${source.url}`,
        durationMs: 0,
        tone: 'info',
      },
    ]);

    const t1 = window.setTimeout(() => {
      setTraceSteps((prev) => [
        ...prev,
        {
          id: `t2-${Date.now()}`,
          stage: '2. HEAD request',
          detail: isCacheHit
            ? `Gửi If-None-Match: ${source.etag}`
            : 'Kiểm tra mã HTTP & header ETag/Last-Modified',
          durationMs: isCacheHit ? 68 : 94,
          tone: shouldRecoverDead ? 'warn' : 'ok',
        },
      ]);
    }, 320);

    const t2 = window.setTimeout(() => {
      if (isCacheHit) {
        setTraceSteps((prev) => [
          ...prev,
          {
            id: `t3-${Date.now()}`,
            stage: '3. HTTP 304 Not Modified',
            detail: 'Bỏ qua tải body XMLTV & giữ nguyên dữ liệu Room hiện tại (0 KB)',
            durationMs: 0,
            tone: 'ok',
          },
        ]);
      } else if (shouldRecoverDead) {
        const jitterDelay = 400 + Math.floor(Math.random() * 140);
        setTraceSteps((prev) => [
          ...prev,
          {
            id: `t3-${Date.now()}`,
            stage: '3. Timeout → Backoff + Jitter',
            detail: `Lần thử 1 timeout, chờ ${jitterDelay}ms trước khi retry tránh đánh thức radio liên tục`,
            durationMs: jitterDelay,
            tone: 'warn',
          },
        ]);
      } else {
        setTraceSteps((prev) => [
          ...prev,
          {
            id: `t3-${Date.now()}`,
            stage: '3. GET Range: bytes=0-131071',
            detail: 'Đọc đủ 128 KB đầu để ước lượng bitrate rồi đóng stream ngay',
            durationMs: 128,
            tone: 'ok',
          },
        ]);
      }
    }, 760);

    const t3 = window.setTimeout(() => {
      const checkedAt = Date.now();
      let newStatus: HealthStatus = 'OK';
      let httpStatus: number | null = isCacheHit ? 304 : 206;
      let latencyMs = isCacheHit ? 68 : 138 + Math.floor(Math.random() * 90);
      let bytesRead = isCacheHit ? 0 : 131072;
      let bitrate: number | null = isCacheHit ? null : Math.round((bytesRead * 8) / latencyMs);
      let retryCount = 0;
      let errorCategory: ErrorCategory = 'NONE';
      let errorDetail: string | null = null;

      if (shouldRecoverDead) {
        newStatus = 'WARNING';
        httpStatus = 200;
        latencyMs = 1560;
        bytesRead = 65536;
        bitrate = Math.round((bytesRead * 8) / latencyMs);
        retryCount = 1;
        errorDetail = 'Khôi phục chậm sau retry backoff';
      }

      setSources((prev) =>
        prev.map((s) =>
          s.id === source.id
            ? {
                ...s,
                status: newStatus,
                lastCheckedMs: checkedAt,
                lastLatencyMs: latencyMs,
                cacheHit304: isCacheHit,
              }
            : s
        )
      );

      const newLog: HealthLog = {
        id: checkedAt,
        sourceId: source.id,
        sourceName: source.name,
        channelId: source.type === 'M3U' ? 'vtv1.hd' : 'nhk.world',
        channelName: source.name,
        streamUrl: source.url,
        httpMethod: isCacheHit ? 'HEAD' : 'GET+Range',
        httpStatus,
        latencyMs,
        dnsMs: Math.round(latencyMs * 0.16),
        tlsMs: Math.round(latencyMs * 0.28),
        ttfbMs: Math.round(latencyMs * 0.62),
        estimatedBitrateKbps: bitrate,
        bytesRead,
        retryCount,
        errorCategory,
        errorDetail,
        status: newStatus,
        checkedAtMs: checkedAt,
        fromCache304: isCacheHit,
      };

      setLogs((prev) => [newLog, ...prev]);
      setTraceSteps((prev) => [
        ...prev,
        {
          id: `t4-${checkedAt}`,
          stage: `4. Ghi Room (${newStatus})`,
          detail: `HTTP ${httpStatus} · ${latencyMs} ms · ${Math.round(bytesRead / 1024)} KB${bitrate ? ` · ~${bitrate} kbps` : ''}`,
          durationMs: 4,
          tone: newStatus === 'OK' ? 'ok' : 'warn',
        },
      ]);
      setProbingSourceId(null);
    }, 1220);

    timersRef.current = [t1, t2, t3];
  };

  const handlePurgeOldLogs = (days: number): number => {
    const cutoff = Date.now() - days * 86_400_000;
    const kept = logs.filter((l) => l.checkedAtMs >= cutoff);
    const removed = logs.length - kept.length;
    setLogs(kept);
    return removed;
  };

  const handleResetDemo = () => {
    clearPendingTimers();
    setProbingSourceId(null);
    setAppInBackground(false);
    setDozeMode(false);
    setSources(INITIAL_SOURCES);
    setLogs(INITIAL_LOGS);
  };

  const handleDownloadReadme = () => {
    const blob = new Blob([README_CONTENT], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Stream Inspector
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#simulator" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Mô phỏng
            </a>
            <a href="#source" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Mã nguồn
            </a>
            <a href="#optimizations" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              Tối ưu OS
            </a>
            <a href="#readme" className="transition-colors hover:text-slate-900 whitespace-nowrap shrink-0">
              README
            </a>
          </nav>

          <button
            type="button"
            onClick={handleDownloadReadme}
            className="h-9 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
          >
            Tải README.md
          </button>
        </div>
      </header>

      {/* Hero + Interactive Simulator Workspace */}
      <main id="top">
        <section id="simulator" className="mx-auto max-w-[1200px] px-6 pb-16 pt-10 md:pt-12">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-slate-500">
              Kotlin · Jetpack Compose (Material 3) · Clean Architecture + MVVM · Tác giả: Remu
            </p>
            <h1 className="mt-2 font-display text-[clamp(2rem,3.6vw,2.9rem)] font-bold leading-[1.12] tracking-tight text-slate-900 [text-wrap:balance]">
              Stream Health &amp; EPG Inspector
            </h1>
            <p className="mt-3 max-w-[66ch] text-[15px] leading-relaxed text-slate-600">
              Bản khởi đầu MVP cho ứng dụng Android kiểm tra sức khỏe luồng phát, chuẩn hóa lịch phát sóng EPG theo múi giờ cục bộ và ghi nhận nhật ký chẩn đoán — ưu tiên tiết kiệm pin, tôn trọng Doze Mode và không phình RAM khi parse file lớn.
            </p>
          </div>

          {/* 2-Column Workspace: Android Prototype + Live OS/Probe Companion */}
          <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-[416px_minmax(0,1fr)]">
            <AndroidSimulator
              activeTab={activeTab}
              onTabChange={setActiveTab}
              sources={sources}
              programs={programs}
              logs={logs}
              targetTimezone={targetTimezone}
              onTimezoneChange={setTargetTimezone}
              probingSourceId={probingSourceId}
              appInBackground={appInBackground}
              onAddOrEditSource={handleAddOrEditSource}
              onProbeSource={handleProbeSource}
              onPurgeOldLogs={handlePurgeOldLogs}
            />

            {/* Right Companion Panel */}
            <div className="flex flex-col gap-6">
              {/* OS Lifecycle Simulator Controls */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-900">
                      Mô phỏng vòng đời &amp; ràng buộc hệ điều hành
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Bật thử các trạng thái dưới đây để thấy cách ứng dụng bảo vệ pin và băng thông.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-slate-200 px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Đặt lại
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={handleToggleBackground}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                      appInBackground
                        ? 'border-amber-300 bg-amber-50 text-[#92400E]'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      {appInBackground ? (
                        <PlayCircle className="h-4 w-4" />
                      ) : (
                        <PauseCircle className="h-4 w-4" />
                      )}
                      {appInBackground ? 'Đưa app trở lại' : 'App vào nền (ON_STOP)'}
                    </div>
                    <p className="mt-1 text-[11px] opacity-80">
                      {appInBackground
                        ? 'Đang dừng mọi probe chủ động.'
                        : 'Hủy tức thì OkHttp Call & Job.'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDozeMode((v) => !v)}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                      dozeMode
                        ? 'border-amber-300 bg-amber-50 text-[#92400E]'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <BatteryLow className="h-4 w-4" />
                      Doze / Pin yếu
                    </div>
                    <p className="mt-1 text-[11px] opacity-80">
                      {dozeMode
                        ? 'WorkManager tạm hoãn quét nền.'
                        : 'Constraints: CONNECTED + pin đủ.'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHttpCacheEnabled((v) => !v)}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                      httpCacheEnabled
                        ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <ShieldCheck className="h-4 w-4" />
                      HTTP Cache / ETag
                    </div>
                    <p className="mt-1 text-[11px] opacity-80">
                      {httpCacheEnabled
                        ? 'Đang bật 304 Not Modified.'
                        : 'Đã tắt (luôn tải lại XMLTV).'}
                    </p>
                  </button>
                </div>

                {dozeMode && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-[#92400E]">
                    Chế độ Doze đang bật: tác vụ định kỳ <code className="font-mono">periodic_stream_health_probe</code> sẽ chờ maintenance window và pin ổn định, không tạo WakeLock.
                  </p>
                )}
              </div>

              {/* Live Probe Trace */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Diễn biến Probe gần nhất
                  </h2>
                  <span className="truncate font-mono text-xs text-slate-500">
                    {traceTitle}
                  </span>
                </div>

                <ol className="mt-4 divide-y divide-slate-100">
                  {traceSteps.map((step) => {
                    const toneColor =
                      step.tone === 'ok'
                        ? 'text-[#15803D]'
                        : step.tone === 'warn'
                        ? 'text-[#B45309]'
                        : step.tone === 'err'
                        ? 'text-[#B91C1C]'
                        : 'text-slate-700';
                    return (
                      <li
                        key={step.id}
                        className="flex items-baseline justify-between gap-4 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className={`font-semibold ${toneColor}`}>{step.stage}</p>
                          <p className="mt-0.5 text-slate-600">{step.detail}</p>
                        </div>
                        <span className="shrink-0 font-mono tabular-nums text-slate-500">
                          {step.durationMs > 0 ? `${step.durationMs} ms` : '—'}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Live Room Tables Overview */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Trạng thái bảng Room cục bộ
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Số bản ghi đồng bộ trực tiếp với tương tác trên bản mô phỏng bên trái.
                </p>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3 font-medium">Bảng</th>
                        <th className="py-2 pr-3 font-medium">Index chính</th>
                        <th className="py-2 pr-3 font-medium">Chính sách</th>
                        <th className="py-2 text-right font-medium">Số dòng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-2.5 pr-3 font-mono font-medium text-slate-900">
                          sources
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-600">
                          url (unique), status
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">Lưu ETag / Last-Modified</td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                          {sources.length}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 font-mono font-medium text-slate-900">
                          epg_programs
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-600">
                          channelId + startEpochMs
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">Lưu UTC epoch, xóa sau 12h</td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                          {programs.length}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-3 font-mono font-medium text-slate-900">
                          health_checks
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-600">
                          checkedAtEpochMs, status
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">TTL tự dọn &gt; 7 ngày</td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                          {logs.length}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        <CodeExplorer />
        <OsOptimizationSection />
        <ReadmeViewer />
      </main>

      <footer className="border-t border-slate-200 bg-[#F6F8FA] py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-2 px-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <span>Stream Health &amp; EPG Inspector · Tác giả: Remu</span>
          <span>Kotlin · Jetpack Compose Material 3 · Apache License 2.0</span>
        </div>
      </footer>
    </div>
  );
}
