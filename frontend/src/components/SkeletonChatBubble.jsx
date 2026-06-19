import React from 'react';

export default function SkeletonChatBubble({ isUser = false }) {
  return (
    <div className={`flex flex-col max-w-[85%] w-full ${isUser ? 'self-end' : 'self-start'}`}>
      {!isUser && (
        <div className="flex items-center gap-2 mb-1.5 pl-1">
          <div className="h-3 w-12 bg-[#111827] rounded animate-pulse"></div>
          <div className="h-2 w-8 bg-[#0d1424] rounded animate-pulse"></div>
        </div>
      )}
      
      <div className={`p-4 ${
        isUser 
          ? 'bg-[rgba(6,182,212,0.05)] border border-[rgba(6,182,212,0.2)] rounded-2xl rounded-tr-sm' 
          : 'bg-[#0d1424] border border-[#1e2d45] rounded-2xl rounded-tl-sm'
      }`}>
        <div className="space-y-2.5">
          <div className={`h-3 rounded animate-pulse ${isUser ? 'bg-[rgba(6,182,212,0.2)] w-[90%]' : 'bg-[#1e2d45] w-full'}`}></div>
          <div className={`h-3 rounded animate-pulse ${isUser ? 'bg-[rgba(6,182,212,0.2)] w-[75%]' : 'bg-[#1e2d45] w-[85%]'}`}></div>
          <div className={`h-3 rounded animate-pulse ${isUser ? 'bg-[rgba(6,182,212,0.2)] w-[60%]' : 'bg-[#1e2d45] w-[40%]'}`}></div>
        </div>
      </div>
    </div>
  );
}
