import React from 'react';

export default function SkeletonProfileCard() {
  return (
    <div className="bg-[#0a0f1a] rounded-[20px] p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6 sm:gap-8 border-t-[4px] border-[#1e2d45]">
      {/* Avatar Skeleton */}
      <div className="relative shrink-0">
        <div className="w-[100px] h-[100px] sm:w-[120px] sm:h-[120px] rounded-full bg-[#111827] border-[4px] border-[#1e2d45] animate-pulse"></div>
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-20 h-6 bg-[#111827] border border-[#1e2d45] rounded-full animate-pulse"></div>
      </div>
      
      {/* Content Skeleton */}
      <div className="flex-1 text-center md:text-left space-y-4 w-full">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-[#111827] rounded-lg animate-pulse mx-auto md:mx-0"></div>
          <div className="h-4 w-32 bg-[#111827] rounded-lg animate-pulse mx-auto md:mx-0"></div>
        </div>
        
        <div className="flex flex-wrap justify-center md:justify-start gap-3 pt-2">
          <div className="h-6 w-24 bg-[#111827] border border-[#1e2d45] rounded-full animate-pulse"></div>
          <div className="h-6 w-24 bg-[#111827] border border-[#1e2d45] rounded-full animate-pulse"></div>
          <div className="h-6 w-24 bg-[#111827] border border-[#1e2d45] rounded-full animate-pulse"></div>
        </div>
      </div>
      
      {/* Stats Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-1 gap-3 w-full md:w-auto shrink-0 mt-4 md:mt-0">
        <div className="bg-[#111827] border border-[#1e2d45] rounded-xl p-4 min-w-[140px] animate-pulse">
          <div className="h-3 w-16 bg-[#1e2d45] rounded mb-2"></div>
          <div className="h-6 w-20 bg-[#1e2d45] rounded"></div>
        </div>
        <div className="bg-[#111827] border border-[#1e2d45] rounded-xl p-4 min-w-[140px] animate-pulse">
          <div className="h-3 w-16 bg-[#1e2d45] rounded mb-2"></div>
          <div className="h-6 w-20 bg-[#1e2d45] rounded"></div>
        </div>
      </div>
    </div>
  );
}
