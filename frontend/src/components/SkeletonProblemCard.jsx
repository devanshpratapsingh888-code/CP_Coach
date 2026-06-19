import React from 'react';

export default function SkeletonProblemCard() {
  return (
    <div className="bg-[#0d1424] border border-[#1e2d45] rounded-[10px] p-[14px] px-[16px] flex flex-col gap-3">
      {/* Top row: Difficulty and tags */}
      <div className="flex items-center justify-between">
        <div className="w-12 h-6 rounded-[4px] skeleton"></div>
        <div className="flex gap-2">
          <div className="w-16 h-5 rounded-[4px] skeleton"></div>
          <div className="w-20 h-5 rounded-[4px] skeleton"></div>
        </div>
      </div>
      
      {/* Title */}
      <div className="w-3/4 h-5 rounded-[4px] skeleton"></div>
      
      {/* Reason text */}
      <div className="w-full h-4 rounded-[4px] skeleton mt-1"></div>
      
      {/* Bottom row: Solved by and link */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#1e2d45]">
        <div className="w-24 h-4 rounded-[4px] skeleton"></div>
        <div className="w-4 h-4 rounded-[4px] skeleton"></div>
      </div>
      
      {/* Match score bar */}
      <div className="w-full h-1 mt-2 rounded-[4px] skeleton"></div>
    </div>
  );
}
