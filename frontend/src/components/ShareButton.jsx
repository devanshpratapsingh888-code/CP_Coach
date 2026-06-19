import React from 'react';
import { Share2 } from 'lucide-react';

export default function ShareButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-850 hover:border-[#10b981] hover:bg-slate-850 text-[12px] font-semibold text-slate-300 hover:text-white transition-all cursor-pointer shadow-sm select-none"
    >
      <Share2 className="w-3.5 h-3.5 text-[#10b981]" />
      <span>Share Profile</span>
    </button>
  );
}
