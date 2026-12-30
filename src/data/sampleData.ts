export type SourceType = 'M3U' | 'XMLTV';
export type HealthStatus = 'OK' | 'WARNING' | 'DEAD';
export type ErrorCategory =
  | 'NONE'
  | 'DNS_NETWORK'
  | 'TIMEOUT'
  | 'HTTP_4XX'
  | 'HTTP_5XX'
  | 'TLS_ERROR'
  | 'PARSE_ERROR'
  | 'CANCELLED';

export interface StreamSource {
  id: number;
  name: string;
  url: string;
  type: SourceType;
  status: HealthStatus;
  channelCount: number;
  lastCheckedMs: number;
  lastLatencyMs: number | null;
  etag: string | null;
  lastModified: string | null;
  cacheHit304: boolean;
}

export interface EpgProgram {
  id: number;
  sourceId: number;
  channelId: string;
  channelName: string;
  streamUrl: string;
  title: string;
  category: string;
  rawStart: string;
  rawStop: string;
  startMs: number;
  stopMs: number;
  codec: string;
  container: string;
}

export interface HealthLog {
  id: number;
  sourceId: number;
  sourceName: string;
  channelId: string;
  channelName: string;
  streamUrl: string;
  httpMethod: 'HEAD' | 'GET+Range';
  httpStatus: number | null;
  latencyMs: number;
  dnsMs: number | null;
  tlsMs: number | null;
  ttfbMs: number | null;
  estimatedBitrateKbps: number | null;
  bytesRead: number;
  retryCount: number;
  errorCategory: ErrorCategory;
  errorDetail: string | null;
  status: HealthStatus;
  checkedAtMs: number;
  fromCache304: boolean;
}

export interface ProbeTraceStep {
  id: string;
  stage: string;
  detail: string;
  durationMs: number;
  tone: 'ok' | 'warn' | 'err' | 'info';
}

export const TIMEZONE_OPTIONS = [
  { id: 'Asia/Ho_Chi_Minh', label: 'Asia/Ho_Chi_Minh (UTC+07:00)' },
  { id: 'Asia/Tokyo', label: 'Asia/Tokyo (UTC+09:00)' },
  { id: 'Europe/London', label: 'Europe/London (GMT / BST)' },
  { id: 'America/New_York', label: 'America/New_York (EST / EDT)' },
  { id: 'UTC', label: 'UTC (+00:00)' },
] as const;

const now = Date.now();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const INITIAL_SOURCES: StreamSource[] = [
  {
    id: 1,
    name: 'VN Broadcast HLS',
    url: 'https://cdn.example-vn.tv/live/master.m3u8',
    type: 'M3U',
    status: 'OK',
    channelCount: 42,
    lastCheckedMs: now - 8 * MIN,
    lastLatencyMs: 148,
    etag: '"v82-f10c"',
    lastModified: 'Wed, 30 Dec 2026 07:10:00 GMT',
    cacheHit304: true,
  },
  {
    id: 2,
    name: 'APAC Regional XMLTV',
    url: 'https://epg.example-apac.net/guide-full.xml',
    type: 'XMLTV',
    status: 'WARNING',
    channelCount: 118,
    lastCheckedMs: now - 24 * MIN,
    lastLatencyMs: 1420,
    etag: '"epg-20261230"',
    lastModified: 'Wed, 30 Dec 2026 06:00:00 GMT',
    cacheHit304: false,
  },
  {
    id: 3,
    name: 'EU Sports Feed',
    url: 'https://stream.eu-sports.example/playlist.m3u8',
    type: 'M3U',
    status: 'OK',
    channelCount: 24,
    lastCheckedMs: now - 14 * MIN,
    lastLatencyMs: 286,
    etag: '"eu-19a3"',
    lastModified: 'Wed, 30 Dec 2026 08:02:00 GMT',
    cacheHit304: true,
  },
  {
    id: 4,
    name: 'Backup Edge Relay',
    url: 'https://relay-02.backup-stream.org/edge.m3u',
    type: 'M3U',
    status: 'DEAD',
    channelCount: 16,
    lastCheckedMs: now - 41 * MIN,
    lastLatencyMs: 6000,
    etag: null,
    lastModified: null,
    cacheHit304: false,
  },
];

export const INITIAL_PROGRAMS: EpgProgram[] = [
  {
    id: 101,
    sourceId: 1,
    channelId: 'vtv1.hd',
    channelName: 'VTV1 HD',
    streamUrl: 'https://cdn.example-vn.tv/live/vtv1.m3u8',
    title: 'Thời sự Toàn cảnh',
    category: 'Tin tức',
    rawStart: '20261230160000 +0000',
    rawStop: '20261230170000 +0000',
    startMs: now - 20 * MIN,
    stopMs: now + 40 * MIN,
    codec: 'H.264 / AAC 128k',
    container: 'HLS (TS)',
  },
  {
    id: 102,
    sourceId: 1,
    channelId: 'htv7.hd',
    channelName: 'HTV7 HD',
    streamUrl: 'https://cdn.example-vn.tv/live/htv7.m3u8',
    title: 'Tạp chí Công nghệ Android',
    category: 'Khoa học',
    rawStart: '20261230234500 +0700',
    rawStop: '20261231004500 +0700',
    startMs: now + 15 * MIN,
    stopMs: now + 75 * MIN,
    codec: 'H.264 / AAC 128k',
    container: 'HLS (fMP4)',
  },
  {
    id: 103,
    sourceId: 2,
    channelId: 'nhk.world',
    channelName: 'NHK World',
    streamUrl: 'https://epg.example-apac.net/live/nhk.m3u8',
    title: 'Asia 24 — Dispatch',
    category: 'Thời sự',
    rawStart: '20261231020000 +0900',
    rawStop: '20261231030000 +0900',
    startMs: now + 45 * MIN,
    stopMs: now + 105 * MIN,
    codec: 'H.265 / AAC 192k',
    container: 'HLS (fMP4)',
  },
  {
    id: 104,
    sourceId: 3,
    channelId: 'eu.sport1',
    channelName: 'EuroSport 1',
    streamUrl: 'https://stream.eu-sports.example/live/es1.m3u8',
    title: 'Alpine Downhill Highlights',
    category: 'Thể thao',
    rawStart: '20261230180000 +0100',
    rawStop: '20261230193000 +0100',
    startMs: now + 2 * HOUR,
    stopMs: now + 3.5 * HOUR,
    codec: 'H.264 / AAC 192k',
    container: 'DASH / HLS',
  },
  {
    id: 105,
    sourceId: 2,
    channelId: 'bbc.news',
    channelName: 'BBC News',
    streamUrl: 'https://epg.example-apac.net/live/bbc.m3u8',
    title: 'Global Business Report',
    category: 'Kinh tế',
    rawStart: '20261230113000 -0500',
    rawStop: '20261230123000 -0500',
    startMs: now - 5 * MIN,
    stopMs: now + 55 * MIN,
    codec: 'H.264 / AAC 128k',
    container: 'HLS (TS)',
  },
  {
    id: 106,
    sourceId: 4,
    channelId: 'edge.02',
    channelName: 'Edge Relay 02',
    streamUrl: 'https://relay-02.backup-stream.org/edge.m3u8',
    title: 'Test Card & Failover Loop',
    category: 'Kỹ thuật',
    rawStart: '20261230190000 +0000',
    rawStop: '20261230210000 +0000',
    startMs: now + 4 * HOUR,
    stopMs: now + 6 * HOUR,
    codec: 'H.264 / Opus',
    container: 'HLS',
  },
];

export const INITIAL_LOGS: HealthLog[] = [
  {
    id: 1,
    sourceId: 1,
    sourceName: 'VN Broadcast HLS',
    channelId: 'vtv1.hd',
    channelName: 'VTV1 HD',
    streamUrl: 'https://cdn.example-vn.tv/live/vtv1.m3u8',
    httpMethod: 'GET+Range',
    httpStatus: 206,
    latencyMs: 148,
    dnsMs: 18,
    tlsMs: 42,
    ttfbMs: 92,
    estimatedBitrateKbps: 4850,
    bytesRead: 131072,
    retryCount: 0,
    errorCategory: 'NONE',
    errorDetail: null,
    status: 'OK',
    checkedAtMs: now - 8 * MIN,
    fromCache304: false,
  },
  {
    id: 2,
    sourceId: 3,
    sourceName: 'EU Sports Feed',
    channelId: 'eu.sport1',
    channelName: 'EuroSport 1',
    streamUrl: 'https://stream.eu-sports.example/live/es1.m3u8',
    httpMethod: 'GET+Range',
    httpStatus: 206,
    latencyMs: 286,
    dnsMs: 36,
    tlsMs: 74,
    ttfbMs: 162,
    estimatedBitrateKbps: 3640,
    bytesRead: 131072,
    retryCount: 0,
    errorCategory: 'NONE',
    errorDetail: null,
    status: 'OK',
    checkedAtMs: now - 14 * MIN,
    fromCache304: false,
  },
  {
    id: 3,
    sourceId: 2,
    sourceName: 'APAC Regional XMLTV',
    channelId: 'nhk.world',
    channelName: 'NHK World',
    streamUrl: 'https://epg.example-apac.net/guide-full.xml',
    httpMethod: 'GET+Range',
    httpStatus: 200,
    latencyMs: 1420,
    dnsMs: 94,
    tlsMs: 188,
    ttfbMs: 840,
    estimatedBitrateKbps: 740,
    bytesRead: 65536,
    retryCount: 1,
    errorCategory: 'NONE',
    errorDetail: 'TTFB cao hơn ngưỡng 800ms',
    status: 'WARNING',
    checkedAtMs: now - 24 * MIN,
    fromCache304: false,
  },
  {
    id: 4,
    sourceId: 4,
    sourceName: 'Backup Edge Relay',
    channelId: 'edge.02',
    channelName: 'Edge Relay 02',
    streamUrl: 'https://relay-02.backup-stream.org/edge.m3u',
    httpMethod: 'HEAD',
    httpStatus: null,
    latencyMs: 6000,
    dnsMs: 220,
    tlsMs: null,
    ttfbMs: null,
    estimatedBitrateKbps: null,
    bytesRead: 0,
    retryCount: 2,
    errorCategory: 'TIMEOUT',
    errorDetail: 'SocketTimeoutException after 6000ms',
    status: 'DEAD',
    checkedAtMs: now - 41 * MIN,
    fromCache304: false,
  },
  {
    id: 5,
    sourceId: 1,
    sourceName: 'VN Broadcast HLS',
    channelId: 'htv7.hd',
    channelName: 'HTV7 HD',
    streamUrl: 'https://cdn.example-vn.tv/live/htv7.m3u8',
    httpMethod: 'HEAD',
    httpStatus: 304,
    latencyMs: 64,
    dnsMs: 12,
    tlsMs: 22,
    ttfbMs: 64,
    estimatedBitrateKbps: null,
    bytesRead: 0,
    retryCount: 0,
    errorCategory: 'NONE',
    errorDetail: null,
    status: 'OK',
    checkedAtMs: now - 8 * DAY,
    fromCache304: true,
  },
  {
    id: 6,
    sourceId: 2,
    sourceName: 'APAC Regional XMLTV',
    channelId: 'bbc.news',
    channelName: 'BBC News',
    streamUrl: 'https://epg.example-apac.net/live/bbc.m3u8',
    httpMethod: 'GET+Range',
    httpStatus: 502,
    latencyMs: 910,
    dnsMs: 42,
    tlsMs: 95,
    ttfbMs: 910,
    estimatedBitrateKbps: null,
    bytesRead: 0,
    retryCount: 2,
    errorCategory: 'HTTP_5XX',
    errorDetail: 'Bad Gateway (HTTP 502)',
    status: 'DEAD',
    checkedAtMs: now - 10 * DAY,
    fromCache304: false,
  },
  {
    id: 7,
    sourceId: 1,
    sourceName: 'VN Broadcast HLS',
    channelId: 'vtv1.hd',
    channelName: 'VTV1 HD',
    streamUrl: 'https://cdn.example-vn.tv/live/vtv1.m3u8',
    httpMethod: 'GET+Range',
    httpStatus: 206,
    latencyMs: 162,
    dnsMs: 19,
    tlsMs: 44,
    ttfbMs: 98,
    estimatedBitrateKbps: 4720,
    bytesRead: 131072,
    retryCount: 0,
    errorCategory: 'NONE',
    errorDetail: null,
    status: 'OK',
    checkedAtMs: now - 3 * HOUR,
    fromCache304: false,
  },
  {
    id: 8,
    sourceId: 1,
    sourceName: 'VN Broadcast HLS',
    channelId: 'vtv1.hd',
    channelName: 'VTV1 HD',
    streamUrl: 'https://cdn.example-vn.tv/live/vtv1.m3u8',
    httpMethod: 'GET+Range',
    httpStatus: 206,
    latencyMs: 134,
    dnsMs: 16,
    tlsMs: 39,
    ttfbMs: 84,
    estimatedBitrateKbps: 5110,
    bytesRead: 131072,
    retryCount: 0,
    errorCategory: 'NONE',
    errorDetail: null,
    status: 'OK',
    checkedAtMs: now - 6 * HOUR,
    fromCache304: false,
  },
  {
    id: 9,
    sourceId: 1,
    sourceName: 'VN Broadcast HLS',
    channelId: 'vtv1.hd',
    channelName: 'VTV1 HD',
    streamUrl: 'https://cdn.example-vn.tv/live/vtv1.m3u8',
    httpMethod: 'GET+Range',
    httpStatus: 206,
    latencyMs: 211,
    dnsMs: 24,
    tlsMs: 56,
    ttfbMs: 128,
    estimatedBitrateKbps: 4210,
    bytesRead: 131072,
    retryCount: 0,
    errorCategory: 'NONE',
    errorDetail: null,
    status: 'OK',
    checkedAtMs: now - 9 * HOUR,
    fromCache304: false,
  },
];

export function formatTimeInZone(epochMs: number, timeZone: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(new Date(epochMs));
}

export function formatOffsetInZone(epochMs: number, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date(epochMs));
    const offset = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
    return offset.replace('GMT', 'UTC');
  } catch {
    return 'UTC';
  }
}

export function formatRelativeAge(epochMs: number): string {
  const diff = Math.max(0, Date.now() - epochMs);
  if (diff < MIN) return 'vừa xong';
  if (diff < HOUR) return `${Math.floor(diff / MIN)} phút trước`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} giờ trước`;
  return `${Math.floor(diff / DAY)} ngày trước`;
}
