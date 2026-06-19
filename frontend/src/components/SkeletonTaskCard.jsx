import React from 'react';

export default function SkeletonTaskCard() {
  return (
    <div className="bg-[#0d1424] border border-[#1e2d45] rounded-[12px] p-4 flex items-start gap-3">
      {/* Radio Circle Skeleton */}
      <div className="mt-1 flex-shrink-0">
        <div className="w-5 h-5 rounded-full border-[2px] border-[#1e2d45] animate-pulse"></div>
      </div>
      
      {/* Content Skeleton */}
      <div className="flex-1 min-w-0 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="h-4 w-[60%] bg-[#111827] rounded animate-pulse"></div>
          <div className="h-4 w-10 bg-[#111827] rounded animate-pulse shrink-0"></div>
        </div>
        
        <div className="space-y-1.5">
          <div className="h-3 w-full bg-[#111827] rounded animate-pulse"></div>
          <div className="h-3 w-[80%] bg-[#111827] rounded animate-pulse"></div>
        </div>
        
        <div className="h-3 w-24 bg-[rgba(6,182,212,0.1)] rounded animate-pulse mt-2"></div>
      </div>
    </div>
  );
}
