import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { README_CONTENT } from '../data/androidFiles';

export function ReadmeViewer() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(README_CONTENT);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([README_CONTENT], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section id="readme" className="scroll-mt-20 border-t border-slate-200 bg-white py-16">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[#1D4ED8]">
              Tài liệu dự án · Tác giả: Remu
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
              README.md
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Đã sao chép' : 'Sao chép Markdown'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Tải README.md
            </button>
          </div>
        </div>

        <pre className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 font-mono text-[12.5px] leading-relaxed text-slate-800 whitespace-pre-wrap">
          {README_CONTENT}
        </pre>
      </div>
    </section>
  );
}
