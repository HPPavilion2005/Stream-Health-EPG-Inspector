import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  CalendarClock,
  CheckCircle2,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  Wifi,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  EpgProgram,
  HealthLog,
  HealthStatus,
  SourceType,
  StreamSource,
  TIMEZONE_OPTIONS,
  formatOffsetInZone,
  formatRelativeAge,
  formatTimeInZone,
} from '../data/sampleData';
import { ChannelDetailSheet } from './ChannelDetailSheet';

export type AndroidTab = 'sources' | 'epg' | 'logs';

interface AndroidSimulatorProps {
  activeTab: AndroidTab;
  onTabChange: (tab: AndroidTab) => void;
  sources: StreamSource[];
  programs: EpgProgram[];
  logs: HealthLog[];
  targetTimezone: string;
  onTimezoneChange: (tz: string) => void;
  probingSourceId: number | null;
  appInBackground: boolean;
  onAddOrEditSource: (input: {
    id?: number;
    name: string;
    url: string;
    type: SourceType;
  }) => void;
  onProbeSource: (source: StreamSource) => void;
  onPurgeOldLogs: (days: number) => number;
}

function StatusLabel({ status }: { status: HealthStatus }) {
  if (status === 'OK') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5" />
        OK
      </span>
    );
  }
  if (status === 'WARNING') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309] whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5" />
        Warning
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C] whitespace-nowrap">
      <XCircle className="h-3.5 w-3.5" />
      Dead
    </span>
  );
}

export function AndroidSimulator({
  activeTab,
  onTabChange,
  sources,
  programs,
  logs,
  targetTimezone,
  onTimezoneChange,
  probingSourceId,
  appInBackground,
  onAddOrEditSource,
  onProbeSource,
  onPurgeOldLogs,
}: AndroidSimulatorProps) {
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [editingSource, setEditingSource] = useState<StreamSource | null>(null);
  const [formName, setFormName] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formType, setFormType] = useState<SourceType>('M3U');

  const [epgQuery, setEpgQuery] = useState('');
  const [epgWindow, setEpgWindow] = useState<'all' | 'now' | 'next3h'>('all');
  const [epgStatusFilter, setEpgStatusFilter] = useState<'ALL' | 'OK' | 'WARNING'>('ALL');

  const [logFilter, setLogFilter] = useState<'ALL' | HealthStatus>('ALL');
  const [purgeNotice, setPurgeNotice] = useState<string | null>(null);

  const [selectedProgram, setSelectedProgram] = useState<EpgProgram | null>(null);

  const sourceMap = useMemo(() => {
    const map = new Map<number, StreamSource>();
    sources.forEach((s) => map.set(s.id, s));
    return map;
  }, [sources]);

  const okCount = sources.filter((s) => s.status === 'OK').length;
  const warnCount = sources.filter((s) => s.status === 'WARNING').length;
  const deadCount = sources.filter((s) => s.status === 'DEAD').length;

  const filteredPrograms = useMemo(() => {
    const now = Date.now();
    return programs.filter((prog) => {
      const srcStatus = sourceMap.get(prog.sourceId)?.status ?? 'OK';
      const matchesQuery =
        epgQuery.trim() === '' ||
        prog.title.toLowerCase().includes(epgQuery.toLowerCase()) ||
        prog.channelName.toLowerCase().includes(epgQuery.toLowerCase());
      const matchesStatus = epgStatusFilter === 'ALL' || srcStatus === epgStatusFilter;
      const matchesWindow =
        epgWindow === 'all' ||
        (epgWindow === 'now' && prog.startMs <= now && prog.stopMs >= now) ||
        (epgWindow === 'next3h' && prog.startMs <= now + 3 * 3600_000 && prog.stopMs >= now);
      return matchesQuery && matchesStatus && matchesWindow;
    });
  }, [programs, sourceMap, epgQuery, epgStatusFilter, epgWindow]);

  const filteredLogs = useMemo(
    () => (logFilter === 'ALL' ? logs : logs.filter((l) => l.status === logFilter)),
    [logs, logFilter]
  );

  const openAddModal = () => {
    setEditingSource(null);
    setFormName('');
    setFormUrl('');
    setFormType('M3U');
    setShowSourceModal(true);
  };

  const openEditModal = (src: StreamSource) => {
    setEditingSource(src);
    setFormName(src.name);
    setFormUrl(src.url);
    setFormType(src.type);
    setShowSourceModal(true);
  };

  const submitSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formUrl.trim()) return;
    onAddOrEditSource({
      id: editingSource?.id,
      name: formName.trim(),
      url: formUrl.trim(),
      type: formType,
    });
    setShowSourceModal(false);
  };

  const handlePurge = () => {
    const removed = onPurgeOldLogs(7);
    setPurgeNotice(
      removed > 0
        ? `Đã dọn ${removed} bản ghi quá hạn (>7 ngày).`
        : 'Không có log nào cũ hơn 7 ngày.'
    );
    setTimeout(() => setPurgeNotice(null), 2400);
  };

  const selectedSourceStatus: HealthStatus = selectedProgram
    ? sourceMap.get(selectedProgram.sourceId)?.status ?? 'OK'
    : 'OK';

  return (
    <div className="mx-auto w-full max-w-[392px]">
      <div className="relative overflow-hidden rounded-[34px] border border-slate-300 bg-white shadow-[0_20px_50px_-24px_rgba(15,23,42,0.28)]">
        {/* Android Status Bar */}
        <div className="flex items-center justify-between bg-[#F8FAFC] px-6 pb-2 pt-3 text-[11px] font-medium text-slate-700">
          <span className="tabular-nums">09:41</span>
          <div className="h-3.5 w-16 rounded-full bg-slate-900/90" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <Wifi className="h-3.5 w-3.5" />
            <BatteryCharging className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* App Viewport */}
        <div className="flex h-[568px] flex-col bg-[#F6F8FA]">
          {/* Background Lifecycle Overlay */}
          {appInBackground && (
            <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-2 text-[11px] text-[#92400E]">
              <span>ON_STOP · Đã hủy probe nền &amp; giải phóng tài nguyên.</span>
            </div>
          )}

          {/* Screen Content */}
          <div className="flex-1 overflow-y-auto px-4 pb-3 pt-3">
            {activeTab === 'sources' && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Nguồn luồng &amp; EPG
                  </h3>
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm
                  </button>
                </div>

                <p className="mt-1 text-xs tabular-nums text-slate-600">
                  OK: <strong className="font-semibold text-[#15803D]">{okCount}</strong>
                  <span className="mx-1.5 text-slate-300">·</span>
                  Warning: <strong className="font-semibold text-[#B45309]">{warnCount}</strong>
                  <span className="mx-1.5 text-slate-300">·</span>
                  Dead: <strong className="font-semibold text-[#B91C1C]">{deadCount}</strong>
                </p>

                <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                  {sources.map((src) => {
                    const isProbing = probingSourceId === src.id;
                    return (
                      <div key={src.id} className="p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(src)}
                            className="min-w-0 text-left"
                            title="Nhấn để sửa nguồn"
                          >
                            <div className="truncate text-sm font-semibold text-slate-900 hover:text-[#1D4ED8]">
                              {src.name}
                            </div>
                            <div className="truncate font-mono text-[11px] text-slate-500">
                              {src.url}
                            </div>
                          </button>
                          <StatusLabel status={src.status} />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0 truncate text-[11px] tabular-nums text-slate-500">
                            {src.type} · {src.channelCount} kênh ·{' '}
                            {src.lastLatencyMs !== null ? `${src.lastLatencyMs} ms` : '—'}
                            {src.cacheHit304 ? ' · 304' : ''}
                          </div>
                          <button
                            type="button"
                            disabled={isProbing}
                            onClick={() => onProbeSource(src)}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
                          >
                            <RefreshCw className={`h-3 w-3 ${isProbing ? 'animate-spin' : ''}`} />
                            {isProbing ? 'Đang đo...' : 'Kiểm tra ngay'}
                          </button>
                        </div>

                        <p className="mt-1.5 text-[10px] text-slate-400">
                          Lần cuối: {formatRelativeAge(src.lastCheckedMs)}
                          {src.etag ? ` · ETag ${src.etag}` : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'epg' && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Lịch phát sóng
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    {formatOffsetInZone(Date.now(), targetTimezone)}
                  </span>
                </div>

                <label className="mt-2 block text-[11px] text-slate-500">
                  Múi giờ chuẩn hóa (Local Device / DST)
                  <select
                    value={targetTimezone}
                    onChange={(e) => onTimezoneChange(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-800 focus:border-[#1D4ED8] focus:outline-none"
                  >
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz.id} value={tz.id}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="relative mt-2.5">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="search"
                    value={epgQuery}
                    onChange={(e) => setEpgQuery(e.target.value)}
                    placeholder="Tìm kênh hoặc chương trình..."
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div className="mt-2.5 flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
                  {(
                    [
                      ['all', 'Tất cả'],
                      ['now', 'Đang phát'],
                      ['next3h', '3 giờ tới'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setEpgWindow(val)}
                      className={`h-7 rounded-md px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        epgWindow === val
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <span className="mx-1 text-slate-300">|</span>
                  {(['ALL', 'OK', 'WARNING'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEpgStatusFilter(st)}
                      className={`h-7 rounded-md px-2 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        epgStatusFilter === st
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st === 'ALL' ? 'Mọi nguồn' : st}
                    </button>
                  ))}
                </div>

                <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                  {filteredPrograms.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-slate-500">
                      Không có chương trình khớp bộ lọc.
                    </div>
                  ) : (
                    filteredPrograms.map((prog) => {
                      const srcStatus = sourceMap.get(prog.sourceId)?.status ?? 'OK';
                      return (
                        <button
                          key={prog.id}
                          type="button"
                          onClick={() => setSelectedProgram(prog)}
                          className="block w-full p-3 text-left transition-colors hover:bg-slate-50"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                            <span className="truncate font-medium text-slate-700">
                              {prog.channelName} · {prog.category}
                            </span>
                            <StatusLabel status={srcStatus} />
                          </div>
                          <div className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                            {prog.title}
                          </div>
                          <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums">
                            <span className="text-[#1D4ED8]">
                              {formatTimeInZone(prog.startMs, targetTimezone)}–
                              {formatTimeInZone(prog.stopMs, targetTimezone)}
                            </span>
                            <span className="text-slate-400">
                              gốc: {prog.rawStart.slice(-5)}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === 'logs' && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Nhật ký sức khỏe
                  </h3>
                  <button
                    type="button"
                    onClick={handlePurge}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa log cũ
                  </button>
                </div>

                {purgeNotice && (
                  <p className="mt-2 text-[11px] font-medium text-[#1D4ED8]">{purgeNotice}</p>
                )}

                <div className="mt-2.5 flex items-center gap-1.5">
                  {(
                    [
                      ['ALL', 'Tất cả'],
                      ['OK', 'OK'],
                      ['WARNING', 'Warning'],
                      ['DEAD', 'Error'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setLogFilter(val)}
                      className={`h-7 rounded-md px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        logFilter === val
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                  {filteredLogs.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-slate-500">
                      Không có bản ghi nào ở mức này.
                    </div>
                  ) : (
                    filteredLogs.map((log) => (
                      <button
                        key={log.id}
                        type="button"
                        onClick={() => {
                          const matching = programs.find((p) => p.channelId === log.channelId);
                          if (matching) {
                            setSelectedProgram(matching);
                          } else {
                            setSelectedProgram({
                              id: log.id,
                              sourceId: log.sourceId,
                              channelId: log.channelId,
                              channelName: log.channelName,
                              streamUrl: log.streamUrl,
                              title: 'Bản ghi chẩn đoán luồng',
                              category: 'Diagnostic',
                              rawStart: '20261230000000 +0000',
                              rawStop: '20261230010000 +0000',
                              startMs: log.checkedAtMs,
                              stopMs: log.checkedAtMs + 3600_000,
                              codec: 'H.264 / AAC',
                              container: 'HLS',
                            });
                          }
                        }}
                        className="block w-full p-3 text-left transition-colors hover:bg-slate-50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-slate-900">
                            {log.channelName}
                          </span>
                          <span
                            className={`font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap ${
                              log.status === 'OK'
                                ? 'text-[#15803D]'
                                : log.status === 'WARNING'
                                ? 'text-[#B45309]'
                                : 'text-[#B91C1C]'
                            }`}
                          >
                            {log.httpStatus ?? 'ERR'} · {log.status}
                          </span>
                        </div>
                        <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-500">
                          {log.httpMethod} · {log.latencyMs} ms ·{' '}
                          {log.estimatedBitrateKbps ? `${log.estimatedBitrateKbps} kbps` : '—'} ·{' '}
                          {Math.round(log.bytesRead / 1024)} KB · r{log.retryCount}
                        </div>
                        {log.errorDetail && (
                          <div
                            className={`mt-0.5 text-[11px] ${
                              log.status === 'WARNING' ? 'text-[#B45309]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {log.errorCategory}: {log.errorDetail}
                          </div>
                        )}
                        <div className="mt-0.5 text-[10px] text-slate-400">
                          {formatRelativeAge(log.checkedAtMs)}
                          {log.fromCache304 ? ' · ETag 304 Not Modified' : ''}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Material 3 Bottom Navigation Bar */}
          <nav
            className="grid grid-cols-3 border-t border-slate-200 bg-white px-2 py-2"
            aria-label="Điều hướng ứng dụng Android"
          >
            {(
              [
                ['sources', 'Nguồn', Radio],
                ['epg', 'EPG', CalendarClock],
                ['logs', 'Nhật ký', Activity],
              ] as const
            ).map(([tabId, label, Icon]) => {
              const active = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => onTabChange(tabId)}
                  className="flex flex-col items-center gap-0.5 py-0.5"
                >
                  <span
                    className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors ${
                      active ? 'bg-[#1D4ED8]/12 text-[#1D4ED8]' : 'text-slate-500'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap ${
                      active ? 'text-[#1D4ED8]' : 'text-slate-600'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Add / Edit Source Modal inside Phone */}
        {showSourceModal && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[1px]">
            <form
              onSubmit={submitSource}
              className="w-full rounded-2xl bg-white p-4 shadow-xl"
            >
              <h4 className="font-display text-base font-semibold text-slate-900">
                {editingSource ? 'Chỉnh sửa nguồn' : 'Thêm nguồn playlist / EPG'}
              </h4>
              <label className="mt-3 block text-xs font-medium text-slate-700">
                Tên nguồn
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ví dụ: Local IPTV Feed"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <label className="mt-2.5 block text-xs font-medium text-slate-700">
                URL nguồn
                <input
                  type="url"
                  required
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://example.com/playlist.m3u8"
                  className="mt-1 h-9 w-full rounded-lg border border-slate-300 px-2.5 font-mono text-xs focus:border-[#1D4ED8] focus:outline-none"
                />
              </label>
              <div className="mt-2.5 flex items-center gap-2">
                {(['M3U', 'XMLTV'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFormType(t)}
                    className={`h-8 flex-1 rounded-lg border text-xs font-medium transition-colors ${
                      formType === t
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSourceModal(false)}
                  className="h-9 rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white hover:bg-[#1E40AF]"
                >
                  Lưu nguồn
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Channel Detail Sheet */}
        {selectedProgram && (
          <ChannelDetailSheet
            program={selectedProgram}
            status={selectedSourceStatus}
            recentLogs={logs.filter((l) => l.channelId === selectedProgram.channelId)}
            targetTimezone={targetTimezone}
            onClose={() => setSelectedProgram(null)}
            onProbeChannel={() => {
              const targetSource = sourceMap.get(selectedProgram.sourceId);
              if (targetSource) {
                onProbeSource(targetSource);
              }
              setSelectedProgram(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
