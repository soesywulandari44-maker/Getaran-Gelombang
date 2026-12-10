/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Download } from 'lucide-react';

export default function App() {
  return (
    <div className="flex flex-col w-full h-screen bg-[#e0f2fe] overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 h-11 bg-slate-900 text-slate-100 border-b border-slate-700 shrink-0">
        <span className="text-xs sm:text-sm font-semibold truncate">
          Simulasi Getaran, Gelombang &amp; Cahaya · SMP Negeri 10 Jember
        </span>
        <a
          href="/simulasi-getaran-gelombang.html"
          download="Simulasi_Getaran_Gelombang_SMPN10Jember.html"
          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-md whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Unduh File HTML Mandiri
        </a>
      </div>
      <iframe
        src="/simulasi-getaran-gelombang.html"
        title="Media Pembelajaran Interaktif: Getaran, Gelombang, Cahaya & Alat Optik — SMP Negeri 10 Jember"
        className="w-full flex-1 border-0 block"
      />
    </div>
  );
}
