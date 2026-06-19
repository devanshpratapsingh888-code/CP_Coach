import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { Eye, EyeOff } from 'lucide-react';

export default function TagChart({ tagSummary }) {
  const [showAll, setShowAll] = useState(false);

  if (!tagSummary || tagSummary.length === 0) {
    return (
      <div className="glass-panel p-6 text-center">
        <p className="text-slate-400 light-theme:text-slate-500">No tag statistics available.</p>
      </div>
    );
  }

  // Filter out tags that have 0 solves
  const activeTags = tagSummary.filter(t => t.solved > 0);
  const displayedTags = showAll ? activeTags : activeTags.slice(0, 12);

  // Custom Tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-950/95 border border-slate-800 p-3 rounded-xl shadow-xl backdrop-blur-md text-xs">
          <p className="text-slate-100 font-bold mb-1.5 uppercase tracking-wide">{data.tag}</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            <span className="text-slate-400">Solved:</span>
            <span className="text-emerald-400 font-bold text-right">{data.solved}</span>
            <span className="text-slate-400">Attempted:</span>
            <span className="text-slate-200 font-bold text-right">{data.attempted}</span>
            <span className="text-slate-400">Solve Rate:</span>
            <span className="text-emerald-400 font-bold text-right">{data.solveRate}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Adjust height based on number of tags to keep layout proportional
  const chartHeight = Math.max(300, displayedTags.length * 32);

  return (
    <div className="glass-panel">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-100 light-theme:text-slate-800">
            🏷️ Solved Topics
          </h3>
          <p className="text-xs text-slate-450 light-theme:text-slate-500">Horizontal breakdown of solved problems per tag</p>
        </div>
        
        {activeTags.length > 12 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="btn-minimal-secondary text-xs !py-1.5 !px-3"
          >
            {showAll ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Show Top 12</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Show All ({activeTags.length})</span>
              </>
            )}
          </button>
        )}
      </div>

      <div style={{ height: `${chartHeight}px` }} className="transition-all duration-300">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={displayedTags}
            layout="vertical"
            margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
          >
            <defs>
              <linearGradient id="tagGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.8}/>
                <stop offset="100%" stopColor="#ec4899" stopOpacity={0.8}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(51, 65, 85, 0.15)" horizontal={false} />
            <XAxis 
              type="number" 
              stroke="#64748b" 
              fontSize={10}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="tag"
              stroke="#94a3b8"
              fontSize={11}
              width={110}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(16, 185, 129, 0.04)' }} />
            <Bar
              dataKey="solved"
              fill="url(#tagGradient)"
              radius={[0, 4, 4, 0]}
              barSize={16}
              animationDuration={800}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
