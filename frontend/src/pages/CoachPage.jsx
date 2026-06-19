import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, BrainCircuit, ExternalLink, Flame, Trophy, CheckCircle2, Circle, Settings2, Clock, Compass, TrendingUp, ListTodo, Zap, Code, ShieldAlert, Sparkles } from 'lucide-react';
import { initializeCoach, sendChatMessage, generatePlan, completeTask } from '../utils/api';
import { useNotification } from '../context/NotificationContext';
import useTimer from '../hooks/useTimer.js';
import { getTimerDuration } from '../utils/timerConfig.js';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts.js';
import { useShortcuts } from '../context/ShortcutsContext.jsx';

const agentConfigs = {
  'Problem Recommender': {
    name: 'Problem Recommender',
    icon: Compass,
    colorClass: 'text-[#10b981]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(16,185,129,0.04)] border-[#10b981]/25 hover:border-[#10b981]/40 shadow-[0_4px_20px_rgba(16,185,129,0.02)]',
    badgeBg: 'bg-[#10b981]/10 text-[#10b981] border border-[#10b981]/20',
  },
  'Performance Analyst': {
    name: 'Performance Analyst',
    icon: TrendingUp,
    colorClass: 'text-[#06b6d4]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(6,182,212,0.04)] border-[#06b6d4]/25 hover:border-[#06b6d4]/40 shadow-[0_4px_20px_rgba(6,182,212,0.02)]',
    badgeBg: 'bg-[#06b6d4]/10 text-[#06b6d4] border border-[#06b6d4]/20',
  },
  'Practice Planner': {
    name: 'Practice Planner',
    icon: ListTodo,
    colorClass: 'text-[#8b5cf6]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(139,92,246,0.04)] border-[#8b5cf6]/25 hover:border-[#8b5cf6]/40 shadow-[0_4px_20px_rgba(139,92,246,0.02)]',
    badgeBg: 'bg-[#8b5cf6]/10 text-[#8b5cf6] border border-[#8b5cf6]/20',
  },
  'Motivation Agent': {
    name: 'Motivation Agent',
    icon: Zap,
    colorClass: 'text-[#f59e0b]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(245,158,11,0.04)] border-[#f59e0b]/25 hover:border-[#f59e0b]/40 shadow-[0_4px_20px_rgba(245,158,11,0.02)]',
    badgeBg: 'bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20',
  },
  'Code Reviewer': {
    name: 'Code Reviewer',
    icon: Code,
    colorClass: 'text-[#ec4899]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(236,72,153,0.04)] border-[#ec4899]/25 hover:border-[#ec4899]/40 shadow-[0_4px_20px_rgba(236,72,153,0.02)]',
    badgeBg: 'bg-[#ec4899]/10 text-[#ec4899] border border-[#ec4899]/20',
  },
  'General': {
    name: 'AI Coach',
    icon: Bot,
    colorClass: 'text-[#6366f1]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(99,102,241,0.04)] border-[#6366f1]/25 hover:border-[#6366f1]/40 shadow-[0_4px_20px_rgba(99,102,241,0.02)]',
    badgeBg: 'bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/20',
  },
  'Coach': {
    name: 'AI Coach',
    icon: Bot,
    colorClass: 'text-[#6366f1]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(99,102,241,0.04)] border-[#6366f1]/25 hover:border-[#6366f1]/40 shadow-[0_4px_20px_rgba(99,102,241,0.02)]',
    badgeBg: 'bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/20',
  },
  'System': {
    name: 'System Alert',
    icon: ShieldAlert,
    colorClass: 'text-[#ef4444]',
    bgClass: 'bg-gradient-to-br from-[#0d1424] to-[rgba(239,68,68,0.04)] border-[#ef4444]/25 hover:border-[#ef4444]/40 shadow-[0_4px_20px_rgba(239,68,68,0.02)]',
    badgeBg: 'bg-[#ef4444]/10 text-[#ef4444] border border-[#ef4444]/20',
  }
};

export default function CoachPage({ handle }) {
  const [initData, setInitData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [hintIndex, setHintIndex] = useState(-1);

  const { triggerHint } = useShortcuts();

  useKeyboardShortcuts({
    'alt+enter': (e) => {
      e.preventDefault();
      if (inputMessage.trim()) {
        handleSendMessage();
        triggerHint('Alt + Enter', 'Sending chat message...');
      }
    },
    'alt+n': (e) => {
      e.preventDefault();
      setShowClearConfirm(true);
      triggerHint('Alt + N', 'Requesting new conversation...');
    },
    'alt+h': (e) => {
      e.preventDefault();
      setHintIndex(prev => {
        const next = (prev + 1) % suggestedPrompts.length;
        setInputMessage(suggestedPrompts[next]);
        triggerHint('Alt + H', `Selected suggested prompt: "${suggestedPrompts[next]}"`);
        return next;
      });
    }
  });

  // Handle plan generation shortcut event
  useEffect(() => {
    const handleGeneratePlanEvent = () => {
      setChatLoading(true);
      generatePlan(handle, { availableHoursPerDay: 2, daysPerWeek: 5, targetRating: 1400 })
        .then(plan => {
          setCurrentPlan(plan);
          addToast({ type: 'success', title: 'Plan Generated', message: 'Your new weekly practice plan is ready.' });
        })
        .catch(err => {
          console.error(err);
          addToast({ type: 'error', title: 'Generation Failed', message: err.message || 'Failed to generate plan.' });
        })
        .finally(() => setChatLoading(false));
    };

    window.addEventListener('shortcuts-generate-plan', handleGeneratePlanEvent);
    return () => window.removeEventListener('shortcuts-generate-plan', handleGeneratePlanEvent);
  }, [handle]);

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

    let contestId = '';
    let index = '';
    if (prob.problemId && prob.problemId.includes('-')) {
      [contestId, index] = prob.problemId.split('-');
    } else if (prob.url) {
      const match = prob.url.match(/\/problem(?:set\/problem)?\/(\d+)\/([A-Z0-9]+)/i);
      if (match) {
        contestId = match[1];
        index = match[2];
      }
    }

    const problemId = `${contestId}-${index}`;
    const url = prob.url || `https://codeforces.com/contest/${contestId}/problem/${index}`;

    if (timer.isActive && timer.contestId === contestId && timer.index === index) {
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
          contestId: contestId,
          index: index,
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
        contestId: contestId,
        index: index,
        taskId: null
      });
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const renderSolveCTA = (prob) => {
    let contestId = '';
    let index = '';
    if (prob.problemId && prob.problemId.includes('-')) {
      [contestId, index] = prob.problemId.split('-');
    } else if (prob.url) {
      const match = prob.url.match(/\/problem(?:set\/problem)?\/(\d+)\/([A-Z0-9]+)/i);
      if (match) {
        contestId = match[1];
        index = match[2];
      }
    }

    const problemId = `${contestId}-${index}`;
    const isThisActive = timer.isActive && timer.contestId === contestId && timer.index === index;
    const isOtherActive = timer.isActive && (timer.contestId !== contestId || timer.index !== index);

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
              : 'bg-[#1e2d45]/50 text-[#64748b] border-transparent'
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
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [streakData, setStreakData] = useState({ streak: 0, longestStreak: 0 });
  
  // Track completed tasks locally for immediate UI update
  const [completedTasks, setCompletedTasks] = useState(new Set());
  
  const { addToast } = useNotification();
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!handle) return;
    
    const fetchInit = async () => {
      try {
        setLoading(true);
        const data = await initializeCoach(handle);
        setInitData(data);
        setCurrentPlan(data.currentPlan);
        setStreakData({ streak: data.streak, longestStreak: data.longestStreak });
        
        if (data.newAchievements && data.newAchievements.length > 0) {
          data.newAchievements.forEach(ach => {
            addToast({
              type: 'achievement',
              title: ach.title,
              message: ach.desc
            });
          });
        }
        
        if (data.motivation) {
          addToast({
            type: 'motivation',
            title: 'Coach Says:',
            message: data.motivation
          });
        }

        const history = (data.conversationHistory || []).map(msg => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          agent: msg.agent_context,
          timestamp: new Date(msg.timestamp)
        }));
        setMessages(history);

      } catch (err) {
        console.error("Failed to init coach:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchInit();
  }, [handle, addToast]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsg = {
      id: Date.now(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setChatLoading(true);

    try {
      const response = await sendChatMessage(handle, userMsg.content, { currentPlan });
      
      const botMsg = {
        id: Date.now() + 1,
        role: 'assistant',
        content: response.message,
        agent: response.agentUsed,
        structuredData: response.structuredData,
        dataType: response.dataType,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, botMsg]);
      
      if (response.dataType === 'plan' && response.structuredData) {
        setCurrentPlan(prev => {
          if (!prev) return prev;
          const newPlan = { ...prev };
          if (newPlan.dailyPlans && newPlan.dailyPlans.length > 0) {
            newPlan.dailyPlans[0].tasks = response.structuredData;
          }
          return newPlan;
        });
      }

    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        id: Date.now() + 2,
        role: 'assistant',
        content: "Oops, I had trouble processing that. Can we try again?",
        agent: 'System',
        timestamp: new Date()
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleTaskComplete = async (taskId) => {
    if (completedTasks.has(taskId)) return;

    // Optimistic UI update
    setCompletedTasks(prev => new Set(prev).add(taskId));

    try {
      const result = await completeTask(handle, taskId);
      if (result.newAchievements && result.newAchievements.length > 0) {
        result.newAchievements.forEach(ach => {
          addToast({ type: 'achievement', title: ach.title, message: ach.desc });
        });
      }
      if (result.motivationMessage) {
        addToast({ type: 'motivation', title: 'Coach Says', message: result.motivationMessage });
      }
      setStreakData({ streak: result.streak, longestStreak: result.longestStreak });
    } catch (err) {
      console.error("Task completion failed", err);
      // Revert optimistic update
      setCompletedTasks(prev => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  };

  const suggestedPrompts = [
    "What should I practice today?",
    "How is my rating trending?",
    "I'm feeling stuck, motivate me",
    "Generate my weekly plan",
    "What are my weakest topics?"
  ];

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#0a0f1a] text-[#94a3b8]">
        <BrainCircuit className="animate-pulse w-12 h-12 text-[#06b6d4] mb-4" />
        <p className="font-semibold tracking-wide">Waking up your AI Coach...</p>
      </div>
    );
  }

  const activeDayIndex = 0; 
  const currentDayPlan = currentPlan?.dailyPlans?.[activeDayIndex];

  return (
    <div className="h-screen bg-[#0a0f1a] text-[#e2e8f0] flex flex-col md:flex-row overflow-hidden font-sans">
      
      {/* Left Column: Chat Interface */}
      <div className="w-full md:w-3/5 lg:w-2/3 h-full flex flex-col border-r border-[#1e2d45]">
        {/* Header */}
        <div className="h-[72px] flex items-center px-6 border-b border-[#1e2d45] bg-[#0d1424] shrink-0">
          <BrainCircuit className="text-[#06b6d4] w-6 h-6 mr-3" />
          <div>
            <h2 className="font-bold text-white flex items-center gap-2 text-[16px]">
              Your AI Coach <div className="w-2 h-2 rounded-full bg-[#10b981] animate-emeraldPulse"></div>
            </h2>
          </div>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col">
          {messages.length === 0 && (
            <div className="text-center mt-20 opacity-50 animate-fadeInScale">
              <Bot className="w-16 h-16 mx-auto mb-4 text-[#64748b] animate-float" />
              <p className="text-[#94a3b8] font-semibold text-[15px]">Say hello to your personal competitive programming coach.</p>
              <p className="text-[#475569] text-xs mt-1">Ask questions, request roadmaps, or update your daily availability.</p>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const config = !isUser ? (agentConfigs[msg.agent] || agentConfigs['Coach']) : null;
            const AgentIcon = config ? config.icon : Bot;

            return (
              <div 
                key={msg.id} 
                className={`flex flex-col max-w-[85%] ${isUser ? 'self-end items-end' : 'self-start items-start'} animate-fadeInUp`}
              >
                {!isUser && (
                  <div className="flex items-center gap-2 mb-1.5 pl-1.5">
                    <span className={`flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${config.badgeBg}`}>
                      <AgentIcon size={12} className="shrink-0" />
                      {config.name}
                    </span>
                    <span className="text-[10px] text-[#64748b]">
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                    </span>
                  </div>
                )}

                {isUser && (
                  <div className="flex items-center gap-2 mb-1.5 pr-1.5">
                    <span className="text-[10px] text-[#64748b]">
                      {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[rgba(6,182,212,0.1)] text-[#06b6d4] border border-[#06b6d4]/20">
                      <User size={12} className="shrink-0" />
                      You
                    </span>
                  </div>
                )}
                
                <div className={`p-4 rounded-2xl transition-all duration-300 ${
                  isUser 
                    ? 'bg-gradient-to-br from-[rgba(6,182,212,0.12)] to-[rgba(99,102,241,0.04)] border border-[#06b6d4]/40 text-white rounded-tr-sm shadow-[0_4px_20px_rgba(6,182,212,0.06)] hover:border-[#06b6d4]/60' 
                    : `${config.bgClass} text-[#e2e8f0] rounded-tl-sm`
                }`}>
                  <p className="whitespace-pre-wrap leading-relaxed text-[14.5px] font-medium selection:bg-emerald-500/20 selection:text-emerald-400">{msg.content}</p>
                  
                  {/* Structured Data rendering inside chat bubble */}
                  {!isUser && msg.dataType === 'problems' && msg.structuredData && (
                    <div className="mt-4 space-y-3">
                      {msg.structuredData.map((p, idx) => (
                        <a 
                          key={idx} 
                          href={p.url} 
                          target="_blank" 
                          rel="noreferrer" 
                          onClick={(e) => handleSolveClick(e, p)}
                          className="block bg-[#070a13]/85 border border-[#1e2d45]/70 hover:border-[#10b981]/50 hover:bg-[#10b981]/5 p-4 rounded-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(16,185,129,0.05)]"
                        >
                          <div className="flex justify-between items-start">
                            <span className="font-bold text-[14.5px] text-white hover:text-[#10b981] hover:underline decoration-2 underline-offset-2 flex items-center gap-1.5">
                              {p.name}
                              <ExternalLink size={12} className="opacity-50" />
                            </span>
                            <span className={`text-[11px] font-mono px-2 py-0.5 rounded font-black ${p.rating >= 1600 ? 'bg-[rgba(139,92,246,0.15)] text-[#c084fc] border border-[#a78bfa]/20' : 'bg-[rgba(16,185,129,0.15)] text-[#34d399] border border-[#34d399]/20'}`}>
                              {p.rating || 'N/A'}
                            </span>
                          </div>
                          <p className="text-[12.5px] text-[#94a3b8] mt-2 leading-relaxed">{p.reason}</p>
                          <div className="mt-3 pt-2.5 border-t border-[#1e2d45]/60 flex justify-end">
                            {renderSolveCTA(p)}
                          </div>
                        </a>
                      ))}
                    </div>
                  )}

                  {!isUser && msg.dataType === 'plan' && msg.structuredData && (
                    <div className="mt-4 space-y-3 bg-[#070a13]/85 p-4 rounded-xl border border-[#1e2d45]/70 shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
                      <p className="text-[10px] font-extrabold text-[#64748b] mb-2.5 uppercase tracking-wider flex items-center gap-1">
                        <Sparkles size={12} className="text-[#8b5cf6]" />
                        Adapted Tasks For Today
                      </p>
                      {msg.structuredData.map((task, idx) => (
                        <div key={idx} className="flex gap-3 text-[13px] items-start p-2 rounded-lg hover:bg-[#111827]/70 transition-colors">
                          <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#06b6d4] shrink-0 animate-pulse" style={{ boxShadow: '0 0 8px rgba(6,182,212,0.8)' }}></div>
                          <div>
                            <span className="font-bold text-[#e2e8f0]">{task.title}</span> 
                            <span className="text-[#64748b] font-mono ml-2 text-[11px]">({task.durationMinutes}m)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                </div>
              </div>
            );
          })}
          
          {chatLoading && (
            <div className="flex items-center gap-3 text-[#64748b] p-4 self-start bg-gradient-to-br from-[#0d1424] to-transparent border border-[#1e2d45]/40 rounded-xl rounded-tl-sm animate-pulse">
              <BrainCircuit size={18} className="animate-spin text-[#06b6d4]" style={{ animationDuration: '3s' }} />
              <span className="text-xs font-semibold text-[#94a3b8]">AI Coach is thinking...</span>
              <div className="flex gap-1">
                <span className="w-1 h-1 rounded-full bg-[#06b6d4] animate-bounce"></span>
                <span className="w-1 h-1 rounded-full bg-[#06b6d4] animate-bounce" style={{animationDelay: '150ms'}}></span>
                <span className="w-1 h-1 rounded-full bg-[#06b6d4] animate-bounce" style={{animationDelay: '300ms'}}></span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-5 bg-[#0a0f1a] border-t border-[#1e2d45] shrink-0">
          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2.5 mb-4 animate-fadeInUp stagger-3">
              {suggestedPrompts.map((p, i) => (
                <button 
                  key={i} 
                  onClick={() => setInputMessage(p)}
                  className="text-[12.5px] font-bold px-4 py-2.5 bg-[#131d30]/50 backdrop-blur-sm border border-[#1e2d45]/70 rounded-full hover:border-[#06b6d4] hover:bg-[#06b6d4]/10 hover:text-white text-[#94a3b8] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_15px_rgba(6,182,212,0.15)] cursor-pointer"
                >
                  ✨ {p}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={handleSendMessage} className="relative flex items-center">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask your coach anything... e.g. 'I only have 1 hour today'"
              className="w-full bg-[#111827] border border-[#1e2d45] rounded-[14px] p-4 pr-14 text-[14px] text-white focus:outline-none focus:border-[#06b6d4] resize-none shadow-[0_2px_10px_rgba(0,0,0,0.2)] transition-colors"
              rows={2}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
            />
            <button 
              type="submit"
              disabled={!inputMessage.trim() || chatLoading}
              className="absolute right-3 bottom-3 p-2.5 bg-gradient-to-br from-[#06b6d4] to-[#0891b2] hover:brightness-110 text-[#0a0f1a] rounded-[10px] transition-all disabled:opacity-50 disabled:scale-100 hover:scale-105"
            >
              <Send size={18} />
            </button>
          </form>
          {showClearConfirm && (
            <div className="flex items-center justify-between gap-3 p-3.5 mt-3 bg-[rgba(239,68,68,0.06)] border border-[rgba(239,68,68,0.15)] rounded-xl animate-fadeInUp">
              <span className="text-[12px] font-semibold text-[#f87171]">
                Clear conversation history and start a new chat?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setShowClearConfirm(false);
                    addToast({
                      type: 'success',
                      title: 'Chat Reset',
                      message: 'Conversation history cleared.'
                    });
                  }}
                  className="px-3.5 py-1 rounded-lg bg-[#ef4444] hover:bg-red-600 hover:brightness-110 text-[#0a0f1a] text-xs font-bold transition-all cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="px-3.5 py-1 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-850 text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  No
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Structured Panels */}
      <div className="w-full md:w-2/5 lg:w-1/3 h-full overflow-y-auto bg-gradient-to-b from-[#080d18] to-[#0a0f1a] border-l border-[#1e2d45]/60 flex flex-col">
        
        {/* Streak & Achievements Panel */}
        <div className="p-6 border-b border-[#1e2d45]/60">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-white text-[16px] tracking-wide flex items-center gap-2">
              <Sparkles size={16} className="text-[#f59e0b]" />
              Consistency Metrics
            </h3>
            <Flame className="text-[#f59e0b] animate-streakFlame" size={20} style={{ filter: 'drop-shadow(0 0 5px rgba(245,158,11,0.5))' }} />
          </div>
          
          <div className="flex gap-4 mb-2">
            <div className={`flex-1 bg-[#111827]/70 backdrop-blur-sm border rounded-[16px] p-5 text-center relative overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.3)] transition-all duration-300 ${
              streakData.streak > 0 ? 'border-[#f59e0b]/40 shadow-[0_0_20px_rgba(245,158,11,0.05)]' : 'border-[#1e2d45]'
            }`}>
              <div className="absolute top-0 right-0 w-24 h-24 bg-[rgba(245,158,11,0.1)] rounded-full blur-2xl -mr-6 -mt-6"></div>
              <span className="block text-[10px] font-extrabold text-[#64748b] uppercase tracking-widest mb-2 relative z-10">Current Streak</span>
              <span className={`text-4xl font-mono font-black flex items-baseline justify-center gap-1.5 relative z-10 ${
                streakData.streak > 0 ? 'gradient-text-fire animate-pulse' : 'text-white'
              }`}>
                {streakData.streak} <span className="text-[12px] text-[#f59e0b] font-extrabold uppercase tracking-wide">days</span>
              </span>
            </div>
            <div className="flex-1 bg-[#0d1424]/60 backdrop-blur-sm border border-[#1e2d45] rounded-[16px] p-5 text-center flex flex-col justify-center shadow-[0_8px_30px_rgba(0,0,0,0.2)]">
              <span className="block text-[10px] font-extrabold text-[#64748b] uppercase tracking-widest mb-2">Longest Streak</span>
              <span className="text-3xl font-mono font-black text-[#94a3b8] flex items-center justify-center gap-2">
                <Trophy size={20} className="text-[#94a3b8]/70" />
                {streakData.longestStreak}
              </span>
            </div>
          </div>
        </div>

        {/* Weekly Plan Panel */}
        <div className="p-6 flex-1">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-white text-[16px] tracking-wide flex items-center gap-2">
              <BrainCircuit size={16} className="text-[#06b6d4]" />
              Today's Training Plan
            </h3>
            <button 
              onClick={() => {
                setChatLoading(true);
                generatePlan(handle, { availableHoursPerDay: 2, daysPerWeek: 5, targetRating: 1400 })
                  .then(plan => {
                    setCurrentPlan(plan);
                    addToast({ type: 'success', title: 'Plan Generated', message: 'Your new weekly practice plan is ready.' });
                  })
                  .catch(err => {
                    console.error(err);
                    addToast({ type: 'error', title: 'Generation Failed', message: err.message || 'Failed to generate plan.' });
                  })
                  .finally(() => setChatLoading(false));
              }}
              className="text-[11px] font-bold px-3 py-1.5 bg-[#111827]/80 border border-[#1e2d45] hover:border-[#8b5cf6] hover:bg-[#8b5cf6]/10 hover:text-white rounded-lg text-[#94a3b8] transition-all duration-300 hover:shadow-[0_0_15px_rgba(139,92,246,0.25)] flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 size={12} className="animate-spin-slow" /> Regenerate
            </button>
          </div>

          {currentDayPlan ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#64748b] mb-3 bg-[#0d1424]/40 border border-[#1e2d45]/50 px-3.5 py-2 rounded-xl shadow-[inset_0_2px_8px_rgba(0,0,0,0.15)]">
                <span className="text-[#10b981] uppercase tracking-widest flex items-center gap-1">
                  <Flame size={12} className="text-[#10b981]" />
                  {currentDayPlan.day}
                </span>
                <span className="text-[#94a3b8]">{currentDayPlan.theme}</span>
              </div>
              
              {currentDayPlan.tasks.map((task) => {
                const isCompleted = completedTasks.has(task.taskId);
                return (
                  <div 
                    key={task.taskId} 
                    className={`border rounded-[14px] p-4 flex items-start gap-3.5 transition-all duration-300 ${
                      isCompleted 
                        ? 'bg-[#0d1424]/40 border-emerald-500/10 opacity-60 grayscale-[30%] scale-[0.99]' 
                        : 'bg-[#0d1424]/95 border-[#1e2d45] hover:border-emerald-500/40 hover:bg-[#0f172a] hover:shadow-[0_8px_24px_rgba(16,185,129,0.06)] hover:-translate-y-0.5'
                    }`}
                  >
                    <button 
                      onClick={() => handleTaskComplete(task.taskId)} 
                      disabled={isCompleted}
                      className={`mt-0.5 flex-shrink-0 transition-all duration-300 ${
                        isCompleted 
                          ? 'text-[#10b981] scale-110' 
                          : 'text-[#475569] hover:text-[#10b981] hover:scale-110 cursor-pointer'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={21} className="animate-checkBounce text-[#10b981]" style={{ filter: 'drop-shadow(0 0 4px rgba(16,185,129,0.4))' }} />
                      ) : (
                        <Circle size={21} />
                      )}
                    </button>
                    <div className={`flex-1 min-w-0 transition-all duration-300 ${isCompleted ? 'line-through decoration-[#475569]' : ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-[14px] font-bold leading-tight ${isCompleted ? 'text-[#64748b]' : 'text-white'}`}>{task.title}</p>
                        <span className="text-[10px] font-mono font-bold text-[#64748b] shrink-0 bg-[#111827] border border-[#1e2d45]/50 px-2 py-0.5 rounded-full">{task.durationMinutes}m</span>
                      </div>
                      <p className={`text-[12.5px] mt-2 line-clamp-2 leading-relaxed ${isCompleted ? 'text-[#475569]' : 'text-[#94a3b8]'}`}>{task.description}</p>
                      {!isCompleted && (
                        task.problemLink ? (
                          <a 
                            href={task.problemLink} 
                            target="_blank" 
                            rel="noreferrer" 
                            className={`inline-flex items-center gap-1.5 mt-3 text-[11px] font-bold uppercase tracking-wider transition-all hover:translate-x-0.5 ${
                              task.type === 'solve' || task.type === 'contest'
                                ? 'text-[#06b6d4] hover:text-[#22d3ee]'
                                : 'text-[#10b981] hover:text-[#34d399]'
                            }`}
                          >
                            {task.type === 'solve' ? 'Solve Challenge' : task.type === 'contest' ? 'Enter Contest' : 'Read Tutorial'}
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <a 
                            href={`https://www.google.com/search?q=site:cp-algorithms.com+OR+site:codeforces.com/blog+${encodeURIComponent(task.title)}`}
                            target="_blank" 
                            rel="noreferrer" 
                            className="inline-flex items-center gap-1.5 mt-3 text-[11px] font-bold uppercase tracking-wider text-[#94a3b8] hover:text-white transition-all hover:translate-x-0.5"
                          >
                            Search Topic <ExternalLink size={12} className="opacity-60" />
                          </a>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center p-8 bg-[#0d1424]/60 backdrop-blur-sm border border-dashed border-[#1e2d45] rounded-[16px] shadow-[inset_0_4px_12px_rgba(0,0,0,0.2)]">
              <p className="text-[13.5px] font-medium text-[#64748b] mb-4">No active practice plan found.</p>
              <button 
                onClick={() => setInputMessage('Generate my weekly plan')}
                className="text-[13px] font-bold px-5 py-3 bg-gradient-to-br from-[#10b981] to-[#059669] hover:brightness-110 text-[#0a0f1a] font-bold rounded-xl transition-all shadow-[0_4px_15px_rgba(16,185,129,0.35)] hover:scale-103 cursor-pointer"
              >
                🚀 Ask Coach to Generate
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
