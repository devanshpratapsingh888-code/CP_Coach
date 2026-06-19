import React, { useState } from 'react';
import { Sparkles, RefreshCw, ExternalLink, ChevronDown, Clock } from 'lucide-react';
import SkeletonProblemCard from './SkeletonProblemCard';
import useTimer from '../hooks/useTimer.js';
import { getTimerDuration } from '../utils/timerConfig.js';

export default function RecommendationEngine({ data, loading, onRefresh, error }) {
  const [activeTab, setActiveTab] = useState('focus'); // 'focus' | 'stretch' | 'explore'
  const [isExpanded, setIsExpanded] = useState(true);

  const timer = useTimer();
  const [confirmOverrideId, setConfirmOverrideId] = useState(null);

  // Format MM:SS
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSolveClick = (e, prob) => {
    e.preventDefault();
    e.stopPropagation();

    const problemId = `${prob.contestId}-${prob.index}`;
    const url = `https://codeforces.com/contest/${prob.contestId}/problem/${prob.index}`;

    if (timer.isActive && timer.contestId === prob.contestId.toString() && timer.index === prob.index.toString()) {
      // Stop timer and open problem
      timer.stopTimer();
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (timer.isActive) {
      // Other timer is active
      if (confirmOverrideId === problemId) {
        // Confirmed, override!
        timer.startTimer({
          name: prob.name,
          url: url,
          rating: prob.rating,
          tags: prob.tags,
          contestId: prob.contestId.toString(),
          index: prob.index.toString(),
          taskId: null
        });
        window.open(url, '_blank', 'noopener,noreferrer');
        setConfirmOverrideId(null);
      } else {
        setConfirmOverrideId(problemId);
      }
    } else {
      // Start timer and open problem
      timer.startTimer({
        name: prob.name,
        url: url,
        rating: prob.rating,
        tags: prob.tags,
        contestId: prob.contestId.toString(),
        index: prob.index.toString(),
        taskId: null
      });
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const renderSolveCTA = (prob) => {
    const problemId = `${prob.contestId}-${prob.index}`;
    const isThisActive = timer.isActive && timer.contestId === prob.contestId.toString() && timer.index === prob.index.toString();
    const isOtherActive = timer.isActive && (timer.contestId !== prob.contestId.toString() || timer.index !== prob.index.toString());

    if (isThisActive) {
      return (
        <span 
          title="Click to stop timer and open problem"
          className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[rgba(16,185,129,0.15)] text-[#10b981] border border-[#10b981]/30 text-[11px] font-bold"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] inline-block animate-pulse"></span>
          Solving... {formatTime(timer.remainingSeconds)}
        </span>
      );
    }

    if (isOtherActive) {
      const isConfirming = confirmOverrideId === problemId;
      return (
        <span 
          className={`px-2 py-0.5 rounded text-[11px] font-bold border transition-colors ${
            isConfirming
              ? 'bg-[rgba(245,158,11,0.25)] text-[#f59e0b] border-[#f59e0b]'
              : 'bg-[#1e2d45]/55 text-[#64748b] border-transparent'
          }`}
        >
          {isConfirming ? 'Stop current & start?' : 'Timer active'}
        </span>
      );
    }

    const formattedDuration = formatTime(getTimerDuration(prob.rating));
    return (
      <span 
        title={`Starts a [${formattedDuration}] timer based on difficulty`}
        className="flex items-center gap-1 text-[11px] font-bold text-[#475569] group-hover:text-[#10b981] transition-colors"
      >
        Solve →
        <Clock className="w-3.5 h-3.5 ml-0.5 opacity-80" />
      </span>
    );
  };

  // Helper to color-code rating badges according to spec
  const getDifficultyBadge = (rating) => {
    if (!rating) return { bg: 'rgba(100,116,139,0.12)', text: '#94a3b8' };
    if (rating < 1200) return { bg: 'rgba(16,185,129,0.12)', text: '#10b981' };
    if (rating < 1600) return { bg: 'rgba(6,182,212,0.12)', text: '#06b6d4' };
    if (rating < 1900) return { bg: 'rgba(139,92,246,0.12)', text: '#8b5cf6' };
    if (rating < 2400) return { bg: 'rgba(245,158,11,0.12)', text: '#f59e0b' };
    return { bg: 'rgba(239,68,68,0.12)', text: '#ef4444' };
  };

  const formatUserCount = (num) => {
    if (!num) return '0';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
  };

  const renderLoadingSkeletons = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(6)].map((_, idx) => (
          <SkeletonProblemCard key={idx} />
        ))}
      </div>
    );
  };

  const focusProblems = data?.focus || [];
  const stretchProblems = data?.stretch || [];
  const exploreProblems = data?.explore || [];
  const meta = data?.meta || {};
  const comfortRating = meta.comfortRating || 800;

  const currentBucketProblems = 
    activeTab === 'focus' ? focusProblems :
    activeTab === 'stretch' ? stretchProblems :
    exploreProblems;

  const hasNoData = focusProblems.length === 0 && stretchProblems.length === 0 && exploreProblems.length === 0;

  return (
    <div className="w-full">
      {/* Collapsible Header */}
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className={`flex items-center justify-between bg-[#0d1424] border border-[#1e2d45] px-5 py-4 cursor-pointer hover:bg-[#111827] hover:border-[#243450] transition-colors ${
          isExpanded ? 'rounded-t-xl border-b-[#111827]' : 'rounded-xl'
        }`}
        style={{ borderLeftWidth: '3px', borderLeftColor: '#06b6d4' }}
      >
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-[#06b6d4]" />
          <h3 className="text-[16px] font-semibold text-white">Smart Recommendations</h3>
          {!loading && !error && (
             <div className="w-2 h-2 rounded-full bg-[#10b981] animate-emeraldPulse ml-2"></div>
          )}
        </div>
        <ChevronDown 
          className={`w-5 h-5 text-[#64748b] transition-transform duration-250 ${isExpanded ? 'rotate-180' : ''}`} 
        />
      </div>

      {/* Content Area */}
      <div 
        className={`bg-[#0a0f1a] border border-[#1e2d45] border-t-0 rounded-b-xl overflow-hidden transition-all duration-300 ${
          isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 border-transparent'
        }`}
      >
        <div className="p-6 space-y-6">
          {/* Controls Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[13px] text-[#94a3b8] mb-1">
                Tailored suggestions based on your performance and weak tags.
              </p>
              {!loading && !error && (
                <span className="text-[12px] text-[#475569] font-medium tracking-wide">
                  Comfort zone: ~{comfortRating}
                </span>
              )}
            </div>

            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex gap-1 bg-[#111827] p-1 rounded-lg border border-[#1e2d45]">
                {['focus', 'stretch', 'explore'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    disabled={loading}
                    className={`px-4 py-1.5 text-[12px] font-semibold capitalize rounded-md transition-all ${
                      activeTab === tab
                        ? 'bg-[rgba(6,182,212,0.15)] text-[#06b6d4] shadow-sm'
                        : 'text-[#64748b] hover:text-[#94a3b8]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <button
                onClick={onRefresh}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] border border-[#1e2d45] text-[#94a3b8] hover:text-white hover:border-[#243450] transition-colors disabled:opacity-50 text-[12px] font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#06b6d4]' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* Error State */}
          {error && (
            <div className="bg-[rgba(239,68,68,0.05)] border border-[rgba(239,68,68,0.2)] rounded-xl p-4 text-[#ef4444] text-[13px] font-medium">
              {error}
            </div>
          )}

          {/* Problem List */}
          {loading ? (
            renderLoadingSkeletons()
          ) : hasNoData ? (
            <div className="text-center py-10 bg-[#0d1424] border border-[#1e2d45] rounded-xl text-[#64748b] text-[13px]">
              No recommendations available right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentBucketProblems.map((prob, idx) => {
                const diffBadge = getDifficultyBadge(prob.rating);
                return (
                  <a
                    key={`${prob.contestId}-${prob.index}-${idx}`}
                    href={`https://codeforces.com/contest/${prob.contestId}/problem/${prob.index}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleSolveClick(e, prob)}
                    className="group block bg-[#0d1424] border border-[#1e2d45] rounded-[10px] p-[14px] px-[16px] transition-all duration-250 hover:-translate-y-0.5 hover:border-[rgba(16,185,129,0.2)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
                  >
                    <div className="flex flex-col h-full justify-between gap-3">
                      
                      {/* Top row: badge & tags */}
                      <div className="flex justify-between items-start">
                        <span 
                          className="font-mono text-[12px] font-[600] px-2 py-0.5 rounded transition-colors group-hover:brightness-110"
                          style={{ backgroundColor: diffBadge.bg, color: diffBadge.text }}
                        >
                          {prob.rating ? `*${prob.rating}` : 'Unrated'}
                        </span>
                        
                        <div className="flex flex-wrap gap-1 justify-end max-w-[60%]">
                          {prob.tags && prob.tags.slice(0, 2).map((tag, i) => (
                            <span key={i} className="text-[10px] font-medium text-[#64748b] bg-[#111827] px-1.5 py-0.5 rounded">
                              {tag.length > 15 ? tag.substring(0, 15) + '...' : tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Title & Reason */}
                      <div>
                        <h4 className="text-[14px] font-[600] text-white group-hover:text-[#10b981] group-hover:underline transition-colors decoration-[#10b981] decoration-2 underline-offset-2">
                          {prob.index}. {prob.name}
                        </h4>
                        {prob.reason && (
                          <p className="text-[12px] italic text-[#64748b] mt-1.5 leading-snug">
                            {prob.reason}
                          </p>
                        )}
                      </div>

                      {/* Bottom Row */}
                      <div className="mt-1 flex items-center justify-between border-t border-[#1e2d45] pt-2.5">
                        <span className="text-[11px] text-[#475569] font-medium">
                          Solved by {formatUserCount(prob.solvedCount)}
                        </span>
                        {renderSolveCTA(prob)}
                      </div>

                      {/* Match Score Bar */}
                      {prob.matchScore && (
                        <div className="w-full bg-[#1e2d45] h-1 mt-0.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-[#10b981] h-full" 
                            style={{ width: `${Math.min(100, Math.max(0, prob.matchScore * 100))}%` }}
                          ></div>
                        </div>
                      )}
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
