import React, { useState, useEffect, useRef } from 'react';
import { X, ExternalLink, Clock, Sparkles, AlertTriangle, Play, Pause, HelpCircle, ChevronRight, RotateCcw } from 'lucide-react';
import useTimer from '../hooks/useTimer.js';
import { useNotification } from '../context/NotificationContext';

export default function ProblemTimer({ handle }) {
  const timer = useTimer();
  const { addToast } = useNotification();
  
  const [hintText, setHintText] = useState('');
  const [isFetchingHint, setIsFetchingHint] = useState(false);
  const [hintPanelExpanded, setHintPanelExpanded] = useState(false);
  const [interventionTriggered, setInterventionTriggered] = useState(false);
  const [interventionResultText, setInterventionResultText] = useState('');
  
  const borderFlashRef = useRef(false);

  // When timer goes inactive, reset local UI states
  useEffect(() => {
    if (!timer.isActive) {
      setHintText('');
      setHintPanelExpanded(false);
      setInterventionTriggered(false);
      setInterventionResultText('');
      borderFlashRef.current = false;
    }
  }, [timer.isActive]);

  // Listen for the focus timer keyboard shortcut event
  useEffect(() => {
    const handleFocusEvent = () => {
      const element = document.getElementById('problem-timer-card');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('animate-focus-flash');
        setTimeout(() => {
          element.classList.remove('animate-focus-flash');
        }, 1500);
      }
    };
    window.addEventListener('shortcuts-focus-timer', handleFocusEvent);
    return () => window.removeEventListener('shortcuts-focus-timer', handleFocusEvent);
  }, []);

  // Handle flash effect on border when timer hits 00:00
  useEffect(() => {
    if (timer.isActive && timer.remainingSeconds === 0 && !borderFlashRef.current) {
      borderFlashRef.current = true;
      setInterventionTriggered(true);
      
      // Play a visual flash on card border
      const element = document.getElementById('problem-timer-card');
      if (element) {
        element.classList.add('animate-border-flash');
        setTimeout(() => {
          element.classList.remove('animate-border-flash');
        }, 500);
      }
    }
  }, [timer.remainingSeconds, timer.isActive]);

  if (!timer.isActive) return null;

  // Color Coding Math
  const isEmerald = timer.remainingSeconds > 0.5 * timer.totalSeconds;
  const isAmber = timer.remainingSeconds >= 0.2 * timer.totalSeconds && timer.remainingSeconds <= 0.5 * timer.totalSeconds;
  const isCrimson = timer.remainingSeconds < 0.2 * timer.totalSeconds;

  let stateColor = '#10b981'; // default emerald
  let stateClass = 'text-[#10b981]';
  let progressClass = 'bg-[#10b981]';
  
  if (isAmber) {
    stateColor = '#f59e0b';
    stateClass = 'text-[#f59e0b]';
    progressClass = 'bg-[#f59e0b]';
  } else if (isCrimson) {
    stateColor = '#ef4444';
    stateClass = 'text-[#ef4444]';
    progressClass = 'bg-[#ef4444]';
  }

  // Format MM:SS
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Helper to color-code rating badge
  const getRatingColor = (rating) => {
    if (!rating) return '#94a3b8';
    if (rating < 1200) return '#10b981';
    if (rating < 1600) return '#06b6d4';
    if (rating < 1900) return '#8b5cf6';
    if (rating < 2400) return '#f59e0b';
    return '#ef4444';
  };

  // Client-side simulated word-by-word stream
  const simulateStream = (fullText) => {
    setHintText('');
    const words = fullText.split(' ');
    let currentIdx = 0;
    let accumulated = '';
    
    const interval = setInterval(() => {
      if (currentIdx >= words.length) {
        clearInterval(interval);
        return;
      }
      accumulated += (currentIdx === 0 ? '' : ' ') + words[currentIdx];
      setHintText(accumulated);
      currentIdx++;
    }, 35);
  };

  // Fetch hint
  const handleFetchHint = async () => {
    // Pause timer
    timer.pauseTimer();
    setHintPanelExpanded(true);
    setIsFetchingHint(true);
    setHintText('');

    try {
      const response = await fetch(`http://localhost:5000/api/timer/hint/${encodeURIComponent(handle || 'anonymous')}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          problemName: timer.problemName,
          problemRating: timer.problemRating,
          problemTags: timer.problemTags
        })
      });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to retrieve hint');
      }

      simulateStream(data.hint || "Try breaking the problem into sub-problems and looking for invariants.");
    } catch (err) {
      setHintText(`Could not retrieve hint: ${err.message}. Try thinking about small test cases.`);
    } finally {
      setIsFetchingHint(false);
    }
  };

  // Intervention Option 1: Hint
  const handleInterventionHint = async () => {
    setIsFetchingHint(true);
    setInterventionResultText('');

    try {
      // Call standard coach route with custom prompt to prevent spoiler
      const response = await fetch(`http://localhost:5000/api/coach/chat/${encodeURIComponent(handle || 'anonymous')}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: `Give me a hint for ${timer.problemName} (rating ${timer.problemRating}, tags: ${timer.problemTags.join(', ')}). Don't spoil the solution. Give a directional nudge only.`
        })
      });
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch coach hint');
      }

      setInterventionResultText(data.message || "Look at the constraints: they suggest an O(N) or O(N log N) solution.");
    } catch (err) {
      setInterventionResultText(`Failed to generate hint: ${err.message}`);
    } finally {
      setIsFetchingHint(false);
    }
  };

  // Intervention Option 3: Skip
  const handleInterventionSkip = async () => {
    if (timer.taskId && handle) {
      try {
        await fetch(`http://localhost:5000/api/coach/plan/${encodeURIComponent(handle)}/task/${timer.taskId}`, {
          method: 'PATCH'
        });
      } catch (err) {
        console.error("Failed to skip task:", err);
      }
    }
    
    addToast({
      type: 'warning',
      title: 'Problem Skipped',
      message: "Marked as too hard. We'll adjust your recommendations."
    });

    timer.stopTimer();
  };

  // Circular progress math
  const r = 70;
  const C = 2 * Math.PI * r; // ~439.82
  const strokeOffset = C - (timer.percentRemaining / 100) * C;

  return (
    <>
      <style>{`
        @keyframes crimsonPulse {
          0%, 100% {
            box-shadow: 0 0 8px rgba(239, 68, 68, 0.4);
            border-color: rgba(239, 68, 68, 0.5);
          }
          50% {
            box-shadow: 0 0 20px rgba(239, 68, 68, 0.7);
            border-color: rgba(239, 68, 68, 1);
          }
        }
        @keyframes borderFlashRed {
          0%, 100% {
            border-color: #1e2d45;
          }
          50% {
            border-color: #ef4444;
            box-shadow: 0 0 24px rgba(239, 68, 68, 0.9);
          }
        }
        @keyframes focusFlash {
          0%, 100% {
            border-color: #1e2d45;
            box-shadow: 0 12px 40px rgba(0,0,0,0.6);
          }
          50% {
            border-color: #10b981;
            box-shadow: 0 0 30px rgba(16,185,129,0.8);
            transform: scale(1.03);
          }
        }
        .animate-crimson-pulse {
          animation: crimsonPulse 1.5s infinite;
        }
        .animate-border-flash {
          animation: borderFlashRed 0.5s ease-in-out 1;
        }
        .animate-focus-flash {
          animation: focusFlash 0.75s ease-in-out 2;
        }
      `}</style>

      <div
        id="problem-timer-card"
        className={`fixed bottom-6 right-6 w-[280px] bg-[#0d1424] border border-[#1e2d45] rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.6)] z-[9999] overflow-hidden transition-all duration-300 transform scale-100 opacity-100 flex flex-col ${
          isCrimson && timer.remainingSeconds > 0 ? 'animate-crimson-pulse' : ''
        }`}
      >
        {/* Header Row */}
        <div className="flex justify-between items-center bg-[#0a0f1a] px-4 py-3 border-b border-[#1e2d45]">
          <div className="flex flex-col min-w-0 pr-2">
            <span 
              className="text-[13px] font-semibold text-white truncate"
              title={timer.problemName}
            >
              {interventionTriggered ? "Time's up!" : timer.problemName}
            </span>
            <span className="text-[10px] text-[#64748b] truncate">
              {timer.index} • CF Contest {timer.contestId}
            </span>
          </div>
          
          <div className="flex items-center gap-2 flex-shrink-0">
            <span 
              className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded"
              style={{ 
                backgroundColor: `${getRatingColor(timer.problemRating)}1F`, 
                color: getRatingColor(timer.problemRating),
                border: `1px solid ${getRatingColor(timer.problemRating)}3D`
              }}
            >
              *{timer.problemRating}
            </span>
            <button
              onClick={() => timer.stopTimer()}
              className="p-1 rounded text-[#64748b] hover:text-white hover:bg-[#111827] transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Timer Body */}
        <div className="p-4 flex flex-col items-center gap-4">
          
          {!interventionTriggered ? (
            <>
              {/* Circular SVG Countdown Ring */}
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full" viewBox="0 0 160 160">
                  {/* Track ring */}
                  <circle
                    cx="80"
                    cy="80"
                    r={r}
                    fill="transparent"
                    stroke="#1e2d45"
                    strokeWidth="4"
                  />
                  {/* Progress ring */}
                  <circle
                    cx="80"
                    cy="80"
                    r={r}
                    fill="transparent"
                    stroke={stateColor}
                    strokeWidth="4"
                    strokeDasharray={C}
                    strokeDashoffset={strokeOffset}
                    strokeLinecap="round"
                    transform="rotate(-90 80 80)"
                    className="transition-all duration-1000 ease-linear"
                  />
                </svg>

                {/* Centered Time display */}
                <div className="absolute flex flex-col items-center">
                  <span className={`font-mono text-[36px] font-[900] leading-none tracking-tight ${stateClass}`}>
                    {timer.isPaused ? "PAUSED" : formatTime(timer.remainingSeconds)}
                  </span>
                  <span className="text-[10px] text-[#475569] uppercase font-bold tracking-widest mt-1">
                    {timer.isPaused ? "Paused" : "Remaining"}
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full">
                <div className="w-full bg-[#1e2d45] h-1 rounded-full overflow-hidden mb-1.5">
                  <div 
                    className={`h-full ${progressClass} transition-all duration-1000 ease-linear`}
                    style={{ width: `${timer.percentRemaining}%` }}
                  ></div>
                </div>
                <div className="flex justify-between items-center text-[11px] text-[#64748b]">
                  <span>Time Limit: {formatTime(timer.totalSeconds)}</span>
                  <span>Elapsed: {formatTime(timer.elapsedSeconds)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              {!hintPanelExpanded ? (
                <div className="grid grid-cols-2 gap-2 w-full mt-1">
                  <button
                    onClick={() => window.open(timer.problemUrl, '_blank', 'noopener,noreferrer')}
                    className="flex items-center justify-center gap-1 py-2 rounded-lg bg-[rgba(16,185,129,0.12)] text-[#10b981] hover:bg-[rgba(16,185,129,0.22)] border border-[rgba(16,185,129,0.25)] text-xs font-bold transition-all cursor-pointer"
                  >
                    Open <ExternalLink size={12} />
                  </button>
                  <button
                    onClick={handleFetchHint}
                    className="flex items-center justify-center gap-1 py-2 rounded-lg bg-[rgba(245,158,11,0.12)] text-[#f59e0b] hover:bg-[rgba(245,158,11,0.22)] border border-[rgba(245,158,11,0.25)] text-xs font-bold transition-all cursor-pointer"
                  >
                    Get Hint <HelpCircle size={12} />
                  </button>
                </div>
              ) : (
                /* Mid-timer Hint Panel */
                <div className="w-full space-y-3 mt-1 text-left bg-[#0a0f1a] p-3 rounded-lg border border-[#1e2d45]">
                  <div className="flex justify-between items-center border-b border-[#1e2d45] pb-1.5">
                    <span className="text-[11px] font-bold text-[#f59e0b] uppercase tracking-wide">Coach Hint</span>
                    <button
                      onClick={() => {
                        setHintPanelExpanded(false);
                        timer.resumeTimer();
                      }}
                      className="flex items-center gap-1 text-[11px] text-[#10b981] font-bold hover:underline cursor-pointer"
                    >
                      Resume <Play size={10} />
                    </button>
                  </div>
                  
                  {isFetchingHint ? (
                    <div className="flex items-center gap-2 text-xs text-[#64748b] py-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b] animate-ping"></span>
                      <span>Coach is thinking...</span>
                    </div>
                  ) : (
                    <p className="text-xs text-[#94a3b8] leading-relaxed whitespace-pre-line">
                      {hintText}
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            /* Intervention Panel when 00:00 */
            <div className="w-full flex flex-col gap-3 text-left">
              <div className="border-b border-[#1e2d45] pb-2">
                <p className="text-[13px] font-semibold text-white">Time's up on this problem</p>
                <p className="text-xs text-[#64748b]">What would you like to do?</p>
              </div>

              {/* Intervention choices */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={handleInterventionHint}
                  disabled={isFetchingHint}
                  className="w-full py-2 px-3 rounded-lg bg-[#111827] border border-[#1e2d45] hover:border-[#8b5cf6] text-xs font-bold text-[#e2e8f0] text-left transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>1. Get a hint from AI Coach</span>
                  <ChevronRight size={14} className="text-[#64748b]" />
                </button>
                
                <button
                  onClick={() => {
                    const editorialUrl = `https://codeforces.com/problemset/problem/${timer.contestId}/${timer.index}`;
                    window.open(editorialUrl, '_blank', 'noopener,noreferrer');
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-[#111827] border border-[#1e2d45] hover:border-[#8b5cf6] text-xs font-bold text-[#e2e8f0] text-left transition-colors flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <span>2. View editorial approach</span>
                    <span className="block text-[10px] font-normal text-[#64748b] mt-0.5">Look for 'Tutorial' in the comments</span>
                  </div>
                  <ExternalLink size={14} className="text-[#64748b] flex-shrink-0" />
                </button>
                
                <button
                  onClick={handleInterventionSkip}
                  className="w-full py-2 px-3 rounded-lg bg-[#111827] border border-[#1e2d45] hover:border-[#ef4444] hover:text-[#ef4444] text-xs font-bold text-[#e2e8f0] text-left transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>3. Skip — mark as too hard</span>
                  <X size={14} className="text-[#64748b] flex-shrink-0" />
                </button>
              </div>

              {/* Show Hint Result Bubble */}
              {isFetchingHint && (
                <div className="flex items-center gap-2 text-xs text-[#64748b] py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8b5cf6] animate-ping"></span>
                  <span>Generating coaching intervention hint...</span>
                </div>
              )}
              
              {interventionResultText && (
                <div className="bg-[rgba(139,92,246,0.06)] border border-[rgba(139,92,246,0.2)] rounded-lg p-3 text-xs text-[#c084fc] leading-relaxed">
                  <p className="font-semibold mb-1 text-[11px] uppercase tracking-wide text-[#8b5cf6]">Coach Hint</p>
                  {interventionResultText}
                </div>
              )}

              {/* Final Footer Info */}
              <div className="border-t border-[#1e2d45] pt-2 mt-1 text-center">
                <span className="block text-[11px] text-[#64748b] font-medium">
                  Time spent: {formatTime(timer.elapsedSeconds)}
                </span>
                <span className="block text-[11px] text-[#475569] italic mt-0.5">
                  Try again tomorrow with fresh eyes 💡
                </span>
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  );
}
