import React from 'react';

export default function SkeletonTagBars() {
  return (
    <div className="bg-[#0a0f1a] rounded-[20px] p-6 border border-[#1e2d45] w-full">
      <div className="h-6 w-40 bg-[#111827] rounded-lg animate-pulse mb-6"></div>
      
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="h-4 w-24 bg-[#111827] rounded animate-pulse"></div>
              <div className="h-4 w-8 bg-[#111827] rounded animate-pulse"></div>
            </div>
            <div className="h-2.5 w-full bg-[#111827] rounded-full overflow-hidden border border-[#1e2d45]">
              <div className="h-full bg-[#1e2d45] animate-pulse" style={{ width: `${Math.max(20, 100 - i * 15)}%` }}></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
