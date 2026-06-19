import React from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Sparkles, PieChart as PieChartIcon, BarChart2 } from 'lucide-react';

export default function ProblemStats({ stats }) {
  const { totalSolved, verdictCounts, difficultyCounts } = stats;

  // 1. Process verdict data for Donut Chart
  const verdictMap = {
    'OK': { name: 'AC (Accepted)', color: '#10b981' },
    'WRONG_ANSWER': { name: 'WA (Wrong Answer)', color: '#ef4444' },
    'TIME_LIMIT_EXCEEDED': { name: 'TLE (Time Limit)', color: '#f59e0b' },
    'MEMORY_LIMIT_EXCEEDED': { name: 'MLE (Memory Limit)', color: '#eab308' },
    'RUNTIME_ERROR': { name: 'RE (Runtime Error)', color: '#8b5cf6' },
    'COMPILATION_ERROR': { name: 'CE (Compilation)', color: '#64748b' }
  };

  const pieData = Object.keys(verdictCounts || {}).map(verdict => {
    const info = verdictMap[verdict] || { name: verdict, color: '#475569' };
    return {
      name: info.name,
      value: verdictCounts[verdict],
      color: info.color
    };
  }).sort((a, b) => b.value - a.value);

  // 2. Process difficulty bucket data for Bar Chart
  const difficultyData = Object.keys(difficultyCounts || {})
    .map(rating => ({
      rating: parseInt(rating),
      count: difficultyCounts[rating]
    }))
    .sort((a, b) => a.rating - b.rating);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      {/* Verdict distribution donut */}
      <div className="bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-6 transition-colors hover:border-[#243450]">
        <h3 className="text-[16px] font-bold mb-1 text-white flex items-center gap-2">
          <PieChartIcon className="w-5 h-5 text-[#8b5cf6]" />
          <span>Verdict Distribution</span>
        </h3>
        <p className="text-[12px] text-[#64748b] mb-6">Breakdown of all submissions by outcome</p>
        
        <div className="h-64 flex flex-col md:flex-row items-center justify-between gap-4">
          {pieData.length > 0 ? (
            <>
              <div className="w-full md:w-1/2 h-full min-h-[160px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius="65%"
                      outerRadius="85%"
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ background: '#0a0f1a', border: '1px solid #1e2d45', borderRadius: '12px' }}
                      itemStyle={{ color: '#e2e8f0', fontSize: '12px', fontWeight: 'bold' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Custom Legend */}
              <div className="w-full md:w-1/2 flex flex-col gap-2.5 overflow-y-auto pr-2">
                {pieData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-[12px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color, boxShadow: `0 0 6px ${item.color}80` }}></span>
                      <span className="text-[#94a3b8] font-semibold truncate">{item.name}</span>
                    </div>
                    <span className="font-mono font-black text-white shrink-0 ml-2">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="w-full text-center text-[#64748b] py-20 font-semibold text-[13px]">No submission history found</div>
          )}
        </div>
      </div>

      {/* Difficulty Buckets Bar Chart */}
      <div className="bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-6 transition-colors hover:border-[#243450] flex flex-col">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div>
            <h3 className="text-[16px] font-bold text-white flex items-center gap-2 mb-1">
              <BarChart2 className="w-5 h-5 text-[#06b6d4]" />
              <span>Difficulty Distribution</span>
            </h3>
            <p className="text-[12px] text-[#64748b]">Solved problems by rating bucket</p>
          </div>
          <div className="bg-[rgba(6,182,212,0.1)] text-[#06b6d4] border border-[rgba(6,182,212,0.2)] text-[12px] px-3 py-1.5 rounded-lg font-bold flex items-center gap-2 shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Solved: {totalSolved}</span>
          </div>
        </div>

        <div className="flex-1 min-h-[220px] w-full">
          {difficultyData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={difficultyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="diffBarGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.9}/>
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.2}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2d45" vertical={false} />
                <XAxis 
                  dataKey="rating" 
                  stroke="#64748b" 
                  fontSize={11} 
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={11} 
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(6, 182, 212, 0.05)' }}
                  contentStyle={{ background: '#0a0f1a', border: '1px solid #1e2d45', borderRadius: '12px' }}
                  itemStyle={{ color: '#e2e8f0', fontSize: '13px', fontWeight: 'bold' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px' }}
                  labelFormatter={(value) => `Rating: ${value}`}
                />
                <Bar 
                  dataKey="count" 
                  fill="url(#diffBarGradient)" 
                  radius={[4, 4, 0, 0]}
                  animationDuration={1000}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#64748b] font-semibold text-[13px]">No solved problems data available</div>
          )}
        </div>
      </div>

    </div>
  );
}
