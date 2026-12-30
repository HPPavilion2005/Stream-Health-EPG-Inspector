import { Check, Copy, Download, FileCode2, FolderTree, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ANDROID_FILES, AndroidSourceFile, PROJECT_TREE_TEXT } from '../data/androidFiles';

const LAYER_LABELS: Record<'all' | AndroidSourceFile['layer'], string> = {
  all: 'Tất cả',
  root: 'README',
  gradle: 'Gradle / XML',
  domain: 'Domain',
  data: 'Data / Room',
  worker: 'WorkManager',
  ui: 'Compose UI',
};

export function CodeExplorer() {
  const defaultFile =
    ANDROID_FILES.find((f) => f.displayName === 'StreamProber.kt') ?? ANDROID_FILES[0];

  const [selectedPath, setSelectedPath] = useState(defaultFile?.path ?? '');
  const [layerFilter, setLayerFilter] = useState<'all' | AndroidSourceFile['layer']>('all');
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<'file' | 'tree' | null>(null);
  const [showTree, setShowTree] = useState(false);

  const visibleFiles = useMemo(() => {
    return ANDROID_FILES.filter((file) => {
      const matchLayer = layerFilter === 'all' || file.layer === layerFilter;
      const matchQuery =
        query.trim() === '' ||
        file.path.toLowerCase().includes(query.toLowerCase()) ||
        file.summary.toLowerCase().includes(query.toLowerCase());
      return matchLayer && matchQuery;
    });
  }, [layerFilter, query]);

  const activeFile =
    ANDROID_FILES.find((f) => f.path === selectedPath) ?? visibleFiles[0] ?? defaultFile;

  const lines = useMemo(() => activeFile?.content.split('\n') ?? [], [activeFile]);

  const handleCopy = async (text: string, key: 'file' | 'tree') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors in restricted frames
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDownloadFile = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.displayName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="source" className="scroll-mt-20 border-t border-slate-200 bg-white py-16">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-[#1D4ED8]">
              Clean Architecture + MVVM · {ANDROID_FILES.length} tệp mã nguồn thật
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
              Cây thư mục &amp; mã nguồn Kotlin / Compose
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Toàn bộ mã nguồn hiển thị trực tiếp từ thư mục <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">android/</code> và <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">README.md</code> trong dự án — có thể sao chép hoặc tải từng tệp.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTree((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <FolderTree className="h-3.5 w-3.5" />
              {showTree ? 'Ẩn cây thư mục' : 'Xem cây thư mục'}
            </button>
            <button
              type="button"
              onClick={() => handleCopy(PROJECT_TREE_TEXT, 'tree')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {copiedKey === 'tree' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedKey === 'tree' ? 'Đã chép cây' : 'Sao chép cây thư mục'}
            </button>
          </div>
        </div>

        {showTree && (
          <pre className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-[#0F172A] p-4 font-mono text-xs leading-relaxed text-slate-200">
            {PROJECT_TREE_TEXT}
          </pre>
        )}

        {/* Layer filter tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5">
          {(Object.keys(LAYER_LABELS) as Array<'all' | AndroidSourceFile['layer']>).map((layer) => (
            <button
              key={layer}
              type="button"
              onClick={() => setLayerFilter(layer)}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                layerFilter === layer
                  ? 'bg-[#1D4ED8] text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {LAYER_LABELS[layer]}
            </button>
          ))}
        </div>

        {/* IDE Split View */}
        <div className="mt-4 grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 lg:grid-cols-[310px_minmax(0,1fr)]">
          {/* File list sidebar */}
          <aside className="flex flex-col border-b border-slate-200 bg-[#F8FAFC] lg:max-h-[600px] lg:border-b-0 lg:border-r">
            <div className="border-b border-slate-200 p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm tệp Kotlin, Room, Worker..."
                  className="h-8 w-full rounded-md border border-slate-300 bg-white pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-[260px] flex-1 overflow-y-auto divide-y divide-slate-200/70 lg:max-h-none">
              {visibleFiles.map((file) => {
                const isSelected = activeFile?.path === file.path;
                return (
                  <button
                    key={file.path}
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    className={`block w-full px-3.5 py-2.5 text-left transition-colors ${
                      isSelected ? 'bg-white text-[#1D4ED8]' : 'text-slate-700 hover:bg-white/70'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileCode2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? 'text-[#1D4ED8]' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate font-mono text-xs font-medium">
                        {file.displayName}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 pl-5.5 text-[11px] leading-snug text-slate-500">
                      {file.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Code Pane */}
          <div className="flex min-w-0 flex-col bg-[#0F172A] text-slate-100 lg:max-h-[600px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0B1220] px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-medium text-slate-100">
                  {activeFile?.path}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {activeFile?.language} · {lines.length} dòng
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải tệp
                </button>
                <button
                  type="button"
                  onClick={() => activeFile && handleCopy(activeFile.content, 'file')}
                  className="inline-flex h-8 items-center gap-1 rounded-md bg-[#1D4ED8] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap"
                >
                  {copiedKey === 'file' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedKey === 'file' ? 'Đã chép' : 'Sao chép'}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 font-mono text-[12.5px] leading-[1.6]">
              <table className="w-full border-collapse">
                <tbody>
                  {lines.map((line, index) => (
                    <tr key={index} className="hover:bg-white/[0.03]">
                      <td className="w-10 select-none pr-4 text-right align-top tabular-nums text-slate-500">
                        {index + 1}
                      </td>
                      <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
