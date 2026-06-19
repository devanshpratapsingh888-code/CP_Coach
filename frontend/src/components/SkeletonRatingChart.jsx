import React from 'react';

export default function SkeletonRatingChart() {
  return (
    <div className="bg-[#0a0f1a] rounded-[20px] p-6 border border-[#1e2d45] w-full">
      <div className="flex justify-between items-center mb-6">
        <div className="h-6 w-32 bg-[#111827] rounded-lg animate-pulse"></div>
        <div className="h-8 w-24 bg-[#111827] rounded-lg animate-pulse border border-[#1e2d45]"></div>
      </div>
      
      <div className="h-[280px] w-full bg-[#0d1424] rounded-xl border border-[#1e2d45] relative overflow-hidden flex items-end p-4 gap-2">
        {/* Fake chart bars using pulses */}
        {[30, 45, 25, 60, 50, 80, 70, 90, 85, 100].map((h, i) => (
          <div key={i} className="flex-1 bg-[#1e2d45] rounded-t-sm opacity-50 animate-pulse" style={{ height: `${h}%`, animationDelay: `${i * 100}ms` }}></div>
        ))}
        {/* Fake grid lines */}
        <div className="absolute inset-0 flex flex-col justify-between py-4 opacity-20 pointer-events-none">
          <div className="w-full h-px bg-[#475569]"></div>
          <div className="w-full h-px bg-[#475569]"></div>
          <div className="w-full h-px bg-[#475569]"></div>
          <div className="w-full h-px bg-[#475569]"></div>
        </div>
      </div>
    </div>
  );
}
