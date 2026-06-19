import React from 'react';
import { ShieldCheck, ShieldAlert, Award, AlertTriangle, Target, Info } from 'lucide-react';

export default function StrengthWeaknessPanel({ strengths, weaknesses }) {
  const renderTagCard = (item, isStrength) => {
    return (
      <div 
        key={item.tag} 
        className={`relative p-4 rounded-xl border transition duration-300 hover:scale-[1.01] ${
          isStrength 
            ? 'bg-emerald-500/5 border-emerald-500/10 hover:border-emerald-500/30' 
            : 'bg-red-500/5 border-red-500/10 hover:border-rose-500/30'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="font-bold text-slate-100 light-theme:text-slate-800 text-sm md:text-base capitalize tracking-wide">
              {item.tag}
            </h4>
            <p className="text-xs text-slate-400 light-theme:text-slate-500 mt-1">
              Solved <span className="font-semibold text-slate-300 light-theme:text-slate-700">{item.solved}</span> / <span className="font-semibold text-slate-300 light-theme:text-slate-700">{item.attempted}</span> unique attempts
            </p>
          </div>
          <div className="text-right">
            <span className={`text-lg md:text-xl font-black ${
              isStrength ? 'text-emerald-450' : 'text-rose-450'
            }`}>
              {item.solveRate}%
            </span>
            <span className="block text-[10px] text-slate-450 uppercase font-semibold">Solve Rate</span>
          </div>
        </div>
        
        {/* Under the hood info */}
        {!isStrength && item.recentFailing && (
          <div className="mt-2 text-[10px] flex items-center gap-1.5 text-rose-400 bg-rose-950/30 px-2 py-1 rounded border border-red-500/10 w-fit">
            <AlertTriangle className="w-3 h-3" />
            <span>Most recent attempts are failing</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* Strengths column */}
      <div className="glass-panel">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100 light-theme:text-slate-800 flex items-center gap-2">
              🔥 Strongest Topics
            </h3>
            <p className="text-xs text-slate-450 light-theme:text-slate-500">Topics where you have high solve rates (&gt;70% solve rate)</p>
          </div>
        </div>
        
        <div className="flex flex-col gap-3 mt-4">
          {strengths && strengths.length > 0 ? (
            strengths.map(item => renderTagCard(item, true))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 px-4 border border-dashed border-slate-800 light-theme:border-slate-200 rounded-xl text-center">
              <Award className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-xs text-slate-400 light-theme:text-slate-500 max-w-xs">
                No strong topics identified yet. Keep practicing and aim for &gt;70% solve rate on topics with at least 5 attempts!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Weaknesses column */}
      <div className="glass-panel">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-red-500/10 text-rose-455 border border-red-500/20">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-100 light-theme:text-slate-800 flex items-center gap-2">
              ⚠️ Focus Areas (Weaknesses)
            </h3>
            <p className="text-xs text-slate-455 light-theme:text-slate-500">Topics requiring attention (&lt;50% solve rate or failing recent attempts)</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 mt-4">
          {weaknesses && weaknesses.length > 0 ? (
            weaknesses.map(item => renderTagCard(item, false))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 px-4 border border-dashed border-slate-800 light-theme:border-slate-200 rounded-xl text-center">
              <Target className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-xs text-slate-400 light-theme:text-slate-500 max-w-xs">
                Awesome! No distinct weaknesses found. You have solid solve rates across all attempted topics.
              </p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
