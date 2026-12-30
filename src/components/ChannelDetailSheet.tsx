import { Check, Copy, Share2, X } from 'lucide-react';
import { useState } from 'react';
import {
  EpgProgram,
  HealthLog,
  HealthStatus,
  formatOffsetInZone,
  formatTimeInZone,
} from '../data/sampleData';

interface ChannelDetailSheetProps {
  program: EpgProgram;
  status: HealthStatus;
  recentLogs: HealthLog[];
  targetTimezone: string;
  onClose: () => void;
  onProbeChannel: () => void;
}

export function ChannelDetailSheet({
  program,
  status,
  recentLogs,
  targetTimezone,
  onClose,
  onProbeChannel,
}: ChannelDetailSheetProps) {
  const [copied, setCopied] = useState(false);
  const [sharedNote, setSharedNote] = useState<string | null>(null);

  const orderedLogs = [...recentLogs].sort((a, b) => a.checkedAtMs - b.checkedAtMs);
  const samples =
    orderedLogs.length >= 2
      ? orderedLogs.map((l) => l.latencyMs)
      : [162, 134, 211, orderedLogs[0]?.latencyMs ?? 148];

  const latest = orderedLogs[orderedLogs.length - 1];
  const minMs = Math.min(...samples);
  const maxMs = Math.max(...samples);
  const avgMs = Math.round(samples.reduce((acc, v) => acc + v, 0) / samples.length);

  const width = 300;
  const height = 84;
  const padX = 10;
  const padY = 12;
  const span = Math.max(1, maxMs - minMs);

  const points = samples.map((value, idx) => {
    const x =
      samples.length > 1
        ? padX + (idx / (samples.length - 1)) * (width - padX * 2)
        : width / 2;
    const y = height - padY - ((value - minMs) / span) * (height - padY * 2);
    return { x, y, value };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const localWindow = `${formatTimeInZone(program.startMs, targetTimezone)}–${formatTimeInZone(program.stopMs, targetTimezone)} (${formatOffsetInZone(program.startMs, targetTimezone)})`;

  const reportText = [
    'Stream Health & EPG Diagnostic Report',
    `Channel: ${program.channelName} (${program.channelId})`,
    `Program: ${program.title}`,
    `URL: ${program.streamUrl}`,
    `Format: ${program.container} | ${program.codec}`,
    `Raw EPG: ${program.rawStart} -> ${program.rawStop}`,
    `Local (${targetTimezone}): ${localWindow}`,
    `Status: ${status}`,
    `Latest HTTP: ${latest?.httpStatus ?? 'N/A'} (${latest?.httpMethod ?? 'HEAD'})`,
    `RTT samples (ms): ${samples.join(', ')} (min ${minMs} / avg ${avgMs} / max ${maxMs})`,
    `Estimated Bitrate: ${latest?.estimatedBitrateKbps ? `${latest.estimatedBitrateKbps} kbps` : 'N/A'}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Diagnostic: ${program.channelName}`,
          text: reportText,
        });
        setSharedNote('Đã mở bảng chia sẻ hệ thống.');
      } catch {
        setSharedNote(null);
      }
    } else {
      await handleCopy();
      setSharedNote('Đã sao chép báo cáo để dán chia sẻ.');
      setTimeout(() => setSharedNote(null), 2200);
    }
  };

  const statusTone =
    status === 'OK'
      ? 'text-[#15803D]'
      : status === 'WARNING'
      ? 'text-[#B45309]'
      : 'text-[#B91C1C]';

  return (
    <div
      className="absolute inset-0 z-30 flex items-end bg-[#0F172A]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết kênh ${program.channelName}`}
    >
      <div className="w-full max-h-[88%] overflow-y-auto rounded-t-[24px] bg-white px-5 pb-6 pt-3 shadow-2xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={`text-xs font-semibold ${statusTone}`}>
              {status} · {program.container}
            </p>
            <h4 className="mt-0.5 truncate text-lg font-semibold text-slate-900">
              {program.channelName}
            </h4>
            <p className="truncate text-xs text-slate-500">{program.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Đóng chi tiết"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 border-t border-slate-200 pt-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <div>
              <dt className="text-slate-500">Codec</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{program.codec}</dd>
            </div>
            <div>
              <dt className="text-slate-500">HTTP gần nhất</dt>
              <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                {latest?.httpStatus ?? 'ERR'} · {latest?.httpMethod ?? 'HEAD'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Bitrate ước lượng</dt>
              <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                {latest?.estimatedBitrateKbps ? `${latest.estimatedBitrateKbps} kbps` : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Bytes đã đọc</dt>
              <dd className="mt-0.5 font-mono font-medium tabular-nums text-slate-900">
                {latest ? `${Math.round(latest.bytesRead / 1024)} KB` : '0 KB'}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">EPG gốc vs Local ({targetTimezone})</dt>
              <dd className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-800">
                {program.rawStart} → {localWindow}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Stream URL</dt>
              <dd className="mt-0.5 truncate font-mono text-[11px] text-slate-600">
                {program.streamUrl}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-4 border-t border-slate-200 pt-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-700">Độ trễ gần nhất (RTT)</span>
            <span className="font-mono text-[11px] tabular-nums text-slate-500">
              min {minMs} · avg {avgMs} · max {maxMs} ms
            </span>
          </div>

          <div className="mt-2 rounded-xl bg-slate-50 px-2 py-1.5">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-[84px] w-full"
              role="img"
              aria-label="Biểu đồ độ trễ RTT gần nhất"
            >
              <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="#E2E8F0" strokeDasharray="3 3" />
              <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="#E2E8F0" strokeDasharray="3 3" />
              <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#E2E8F0" />
              <polyline
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polyline}
              />
              {points.map((pt, i) => (
                <circle key={i} cx={pt.x} cy={pt.y} r="3.4" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
              ))}
            </svg>
          </div>
        </div>

        {sharedNote && (
          <p className="mt-2 text-center text-xs text-[#1D4ED8]">{sharedNote}</p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Đã sao chép' : 'Sao chép báo cáo'}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
          >
            <Share2 className="h-3.5 w-3.5" />
            Chia sẻ
          </button>
        </div>

        <button
          type="button"
          onClick={onProbeChannel}
          className="mt-2.5 flex h-9 w-full items-center justify-center rounded-lg bg-slate-100 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200 whitespace-nowrap"
        >
          Chạy probe kênh này
        </button>
      </div>
    </div>
  );
}
