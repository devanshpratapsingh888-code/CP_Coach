import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  ChevronRight, 
  ChevronLeft, 
  Check, 
  ArrowRight, 
  Brain, 
  Calendar, 
  Code, 
  Flame, 
  TrendingUp, 
  Trophy, 
  MessageSquare,
  Activity,
  Award
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { fetchPrediction } from '../utils/api.js';

export default function OnboardingFlow({ data, track, onComplete }) {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = track === 'beginner' ? 5 : 3;

  // Track A Step 5: Interactive Goal Setter
  const [targetRating, setTargetRating] = useState('');
  const [calculating, setCalculating] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [goalError, setGoalError] = useState(null);
  const [showComplete, setShowComplete] = useState(false);

  // Track B Step 3: Mock Chat Bubbles Stagger
  const [visibleBubbles, setVisibleBubbles] = useState(0);

  useEffect(() => {
    if (track === 'experienced' && currentStep === 3) {
      setVisibleBubbles(0);
      const t1 = setTimeout(() => setVisibleBubbles(1), 500);
      const t2 = setTimeout(() => setVisibleBubbles(2), 1500);
      const t3 = setTimeout(() => setVisibleBubbles(3), 2500);
      const t4 = setTimeout(() => setVisibleBubbles(4), 3500);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    }
  }, [track, currentStep]);

  if (!data) return null;

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSkipAll = () => {
    onComplete('dashboard'); // Skip always goes to dashboard
  };

  // Rank name and color calculations
  const getRankDetails = (val) => {
    const rating = parseInt(val, 10);
    if (isNaN(rating) || rating <= 0) return { label: 'Unrated', color: 'text-[#94a3b8]', badgeColor: 'bg-slate-800' };
    if (rating < 1200) return { label: 'Newbie', color: 'text-[#94a3b8]', badgeColor: 'bg-slate-800' };
    if (rating < 1400) return { label: 'Pupil', color: 'text-[#10b981]', badgeColor: 'bg-emerald-500/10 border border-emerald-500/20' };
    if (rating < 1600) return { label: 'Specialist', color: 'text-[#03a89e]', badgeColor: 'bg-cyan-500/10 border border-cyan-500/20' };
    if (rating < 1900) return { label: 'Expert', color: 'text-[#3b82f6]', badgeColor: 'bg-blue-500/10 border border-blue-500/20' };
    if (rating < 2200) return { label: 'Candidate Master', color: 'text-[#aa00aa]', badgeColor: 'bg-purple-500/10 border border-purple-500/20' };
    if (rating < 2400) return { label: 'Master', color: 'text-[#ff8c00]', badgeColor: 'bg-orange-500/10 border border-orange-500/20' };
    return { label: 'Grandmaster', color: 'text-[#ef4444]', badgeColor: 'bg-red-500/10 border border-red-500/20' };
  };

  const getRankColorHex = (rankName) => {
    const r = rankName?.toLowerCase() || '';
    if (r.includes('newbie')) return '#808080';
    if (r.includes('pupil')) return '#008000';
    if (r.includes('specialist')) return '#03a89e';
    if (r.includes('expert')) return '#0000ff';
    if (r.includes('candidate master')) return '#aa00aa';
    if (r.includes('master')) return '#ff8c00';
    if (r.includes('grandmaster')) return '#ff0000';
    return '#94a3b8';
  };

  const userRank = getRankDetails(data.currentRating);

  // Confetti burst for final screens
  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#10b981', '#06b6d4', '#34d399', '#22d3ee']
    });
  };

  // Track A Step 5 Pred
  const handleCalculateGoal = async (e) => {
    e.preventDefault();
    const ratingVal = parseInt(targetRating, 10);
    if (isNaN(ratingVal) || ratingVal < 0 || ratingVal > 4000) return;

    setCalculating(true);
    setGoalError(null);
    try {
      if (data.contestCount === 0) {
        // Mock prediction for unrated profiles
        setTimeout(() => {
          setPrediction({
            goalSetting: {
              contestsNeeded: 6,
              reachable: true
            }
          });
          setCalculating(false);
          setShowComplete(true);
          triggerConfetti();
        }, 1200);
      } else {
        const res = await fetchPrediction(data.handle, ratingVal, 10);
        setPrediction(res);
        setCalculating(false);
        setShowComplete(true);
        triggerConfetti();
      }
    } catch (err) {
      console.error(err);
      setGoalError('Unable to calculate rating trajectory. Setting manual goal.');
      setPrediction({
        goalSetting: {
          contestsNeeded: 7,
          reachable: true
        }
      });
      setCalculating(false);
      setShowComplete(true);
      triggerConfetti();
    }
  };

  // 15 common tags
  const tagsList = [
    { tag: 'dp', desc: 'Dynamic Programming: breaking problems into subproblems' },
    { tag: 'graphs', desc: 'Graph theory: BFS, DFS, shortest paths' },
    { tag: 'math', desc: 'Number theory, combinatorics, modular arithmetic' },
    { tag: 'greedy', desc: 'Greedy: making locally optimal choices at each step' },
    { tag: 'implementation', desc: 'Implementation: coding the logic straight forwardly' },
    { tag: 'sorting', desc: 'Sorting & searching arrays and ranges' },
    { tag: 'data structures', desc: 'Data structures: Segment trees, Fenwick trees, DSU' },
    { tag: 'binary search', desc: 'Binary search: searching values monotonically' },
    { tag: 'geometry', desc: 'Geometry: points, lines, angles, polygons' },
    { tag: 'strings', desc: 'Strings: suffix structures, hashing, KMP' },
    { tag: 'dfs and similar', desc: 'DFS and similar graph traversals' },
    { tag: 'constructive algorithms', desc: 'Constructive: building valid configuration directly' },
    { tag: 'bitmasks', desc: 'Bitmasks: bitwise operations and subsets' },
    { tag: 'two pointers', desc: 'Two pointers: scanning with two indexes' },
    { tag: 'combinatorics', desc: 'Combinatorics: counting, combinations, permutations' }
  ];

  return (
    <div className="fixed inset-0 w-full h-full bg-[#0a0f1a] z-[9998] flex flex-col justify-between overflow-y-auto font-sans pb-8">
      {/* Background Glows */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-emerald-500/5 blur-[120px]"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-cyan-500/5 blur-[120px]"></div>
        <div className="absolute inset-0 opacity-[0.02]" 
             style={{ 
               backgroundImage: 'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
               backgroundSize: '40px 40px'
             }}>
        </div>
      </div>

      {/* ─── Header ─── */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 max-w-5xl mx-auto w-full">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <span className="font-black tracking-wider text-slate-100 text-sm">CP COACH</span>
        </div>

        {/* Skip tour link */}
        <button 
          onClick={handleSkipAll}
          className="text-xs font-semibold text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
        >
          Skip tour &rarr;
        </button>
      </header>

      {/* ─── Wizard Content ─── */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 max-w-[640px] mx-auto w-full">
        
        {/* Step Indicator Dots */}
        <div className="flex items-center gap-4 mb-10 w-full justify-center">
          {Array.from({ length: totalSteps }).map((_, idx) => {
            const stepNum = idx + 1;
            const isActive = currentStep === stepNum;
            const isCompleted = currentStep > stepNum;
            return (
              <React.Fragment key={stepNum}>
                {idx > 0 && (
                  <div className={`h-[2px] w-8 md:w-16 rounded transition-colors duration-300 ${
                    isCompleted ? 'bg-emerald-500' : 'bg-[#1e2d45]'
                  }`}></div>
                )}
                <div 
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-300 border ${
                    isActive 
                      ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10 shadow-[0_0_10px_rgba(16,185,129,0.3)] scale-110' 
                      : isCompleted 
                        ? 'border-emerald-500 text-[#0a0f1a] bg-emerald-500' 
                        : 'border-[#1e2d45] text-slate-500 bg-[#0d1424]'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : stepNum}
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Step Cards with fadeInUp Animation */}
        <div className="w-full animate-[fadeInUp_0.35s_ease-out_both]">
          {track === 'beginner' ? (
            /* ━━━━━━━━━━━━━━━━━━━━━━━━ TRACK A (BEGINNER) ━━━━━━━━━━━━━━━━━━━━━━━━ */
            <div>
              {currentStep === 1 && (
                <div className="text-center space-y-6">
                  <h2 className="text-2xl md:text-3xl font-extrabold text-white leading-tight">
                    Welcome to CP Coach, <span className="gradient-text-emerald">{data.handle}</span> 👋
                  </h2>
                  <p className="text-sm text-[#94a3b8] max-w-md mx-auto">
                    Let's get you set up for your competitive programming journey. We've fetched your statistics from Codeforces.
                  </p>

                  {/* Rank Card */}
                  <div className="card p-6 max-w-sm mx-auto bg-[#0d1424] border border-[#1e2d45] rounded-2xl shadow-xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-slate-400 border border-[#1e2d45]">
                        <Award className="w-6 h-6 text-[#94a3b8]" />
                      </div>
                      <div className="text-left">
                        <h4 className="font-bold text-white text-sm">{data.handle}</h4>
                        <span className={`text-xs font-semibold uppercase tracking-wider ${userRank.color}`}>
                          {userRank.label}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-black text-white font-mono">
                        {data.currentRating || 'Unrated'}
                      </span>
                      <p className="text-[10px] text-slate-500">Rating</p>
                    </div>
                  </div>

                  <p className="text-xs text-emerald-400 font-medium">
                    {data.currentRating === 0 || !data.currentRating
                      ? "You're just getting started — that's the best time to begin."
                      : `You're a ${userRank.label}. Let's get you to the next level.`}
                  </p>

                  <div className="pt-4">
                    <button 
                      onClick={handleNext}
                      className="px-8 py-3 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-extrabold text-sm hover:brightness-110 hover:scale-[1.02] transition-all flex items-center gap-2 mx-auto cursor-pointer"
                    >
                      Let's begin <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-4 text-center">
                  <div>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white">Understanding Your Rating</h2>
                    <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                      Codeforces assigns you a rating based on your contest performance.
                    </p>
                  </div>

                  {/* Animated Rank Ladder */}
                  <div className="flex flex-col gap-1.5 max-w-xs md:max-w-sm mx-auto bg-[#0d1424] border border-[#1e2d45] rounded-xl p-3.5 shadow-lg">
                    {[
                      { name: 'Grandmaster', range: '2400+', color: '#ff0000' },
                      { name: 'Master', range: '2100–2399', color: '#ff8c00' },
                      { name: 'Candidate Master', range: '1900–2099', color: '#aa00aa' },
                      { name: 'Expert', range: '1600–1899', color: '#0000ff' },
                      { name: 'Specialist', range: '1400–1599', color: '#03a89e' },
                      { name: 'Pupil', range: '1200–1399', color: '#008000' },
                      { name: 'Newbie', range: '0–1199', color: '#808080' }
                    ].map((tier, idx) => {
                      const userRating = data.currentRating || 0;
                      
                      // Match user's rating to ladder tier
                      let isUserTier = false;
                      if (idx === 6 && userRating < 1200) isUserTier = true;
                      else if (idx === 5 && userRating >= 1200 && userRating < 1400) isUserTier = true;
                      else if (idx === 4 && userRating >= 1400 && userRating < 1600) isUserTier = true;
                      else if (idx === 3 && userRating >= 1600 && userRating < 1900) isUserTier = true;
                      else if (idx === 2 && userRating >= 1900 && userRating < 2100) isUserTier = true;
                      else if (idx === 1 && userRating >= 2100 && userRating < 2400) isUserTier = true;
                      else if (idx === 0 && userRating >= 2400) isUserTier = true;

                      // Ranks above are goals
                      let isAbove = false;
                      if (idx === 5 && userRating < 1200) isAbove = true;
                      else if (idx === 4 && userRating < 1400) isAbove = true;
                      else if (idx === 3 && userRating < 1600) isAbove = true;
                      else if (idx === 2 && userRating < 1900) isAbove = true;
                      else if (idx === 1 && userRating < 2100) isAbove = true;
                      else if (idx === 0 && userRating < 2400) isAbove = true;

                      return (
                        <div 
                          key={tier.name}
                          className={`flex items-center justify-between px-3 py-1.5 rounded-lg border transition-all duration-200 ${
                            isUserTier 
                              ? 'bg-emerald-500/10 border-emerald-500/40' 
                              : 'border-transparent'
                          } ${isAbove ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-center gap-2">
                            <div 
                              className={`w-3.5 h-3.5 rounded-full ${isUserTier ? 'animate-pulse' : ''}`}
                              style={{ 
                                backgroundColor: tier.color,
                                boxShadow: isUserTier ? `0 0 10px ${tier.color}` : 'none'
                              }}
                            ></div>
                            <span className="font-bold text-xs text-white">{tier.name}</span>
                            <span className="font-mono text-[9px] text-[#64748b]">({tier.range})</span>
                          </div>
                          
                          {isUserTier && (
                            <div className="flex items-center gap-1 text-[#10b981] text-[10px] font-bold animate-[pulse_2s_infinite]">
                              <span>You</span>
                              <span className="text-[12px]">&larr;</span>
                            </div>
                          )}

                          {isAbove && idx === (userRating < 1200 ? 5 : (userRating < 1400 ? 4 : (userRating < 1600 ? 3 : (userRating < 1900 ? 2 : (userRating < 2100 ? 1 : 0))))) && (
                            <span className="text-[8px] uppercase tracking-wider text-emerald-400 font-extrabold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                              Your Next Goal
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    Codeforces contests raise or lower your rating depending on your performance. Your primary goal is to climb this ladder.
                  </p>

                  {/* Highlight Box */}
                  <div className="card-glow-emerald p-3 bg-emerald-500/5 rounded-xl border border-emerald-500/20 max-w-md mx-auto">
                    <span className="text-xs text-white">
                      Your current rating: <strong className="text-emerald-400 font-mono">{data.currentRating || 0}</strong> &mdash;{' '}
                      <strong className="text-emerald-400 font-mono">{data.nextRank.pointsNeeded}</strong> points to{' '}
                      <strong className="text-emerald-400">{data.nextRank.name}</strong>
                    </span>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-4 text-center">
                  <div>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white">How Problems Are Organized</h2>
                    <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                      Every problem on Codeforces is tagged with the algorithms and techniques needed to solve it.
                    </p>
                  </div>

                  {/* Organic Tag Cloud */}
                  <div className="card p-5 bg-[#0d1424]/80 border border-[#1e2d45] rounded-2xl flex flex-wrap gap-2 justify-center items-center py-6 min-h-[160px]">
                    {tagsList.map((tagItem) => {
                      const isWeak = data.weakTags?.includes(tagItem.tag);
                      
                      // Determine tag styles based on tag hierarchy
                      let sizeClass = 'text-[10px] px-2 py-0.5 bg-slate-800/40 text-slate-300 border border-[#1e2d45] rounded-md';
                      if (['dp', 'graphs', 'math'].includes(tagItem.tag)) {
                        sizeClass = 'text-xs px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold rounded-xl';
                      } else if (['greedy', 'implementation', 'sorting', 'data structures', 'binary search'].includes(tagItem.tag)) {
                        sizeClass = 'text-[11px] px-2.5 py-1 bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold rounded-lg';
                      }

                      if (isWeak) {
                        sizeClass = 'text-xs px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 font-bold rounded-full';
                      }

                      return (
                        <div key={tagItem.tag} className="group relative inline-block">
                          <span className={`cursor-help transition-all duration-200 hover:scale-105 select-none ${sizeClass}`}>
                            {tagItem.tag}
                          </span>
                          {/* Tooltip */}
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-52 p-2 bg-[#0a0f1a] border border-[#1e2d45] text-slate-200 text-[10px] rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 text-center font-normal leading-normal">
                            {tagItem.desc}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    CP Coach tracks your solve rate per tag to identify exactly where you need to improve. Hover on tags to see their meaning.
                  </p>

                  {/* Weak tags display */}
                  {data.weakTags?.length > 0 && (
                    <div className="p-3 bg-red-500/5 border border-red-500/25 rounded-xl max-w-md mx-auto">
                      <p className="text-[11px] text-[#f87171] mb-1.5 font-medium">Based on your history, focus on:</p>
                      <div className="flex flex-wrap gap-1.5 justify-center">
                        {data.weakTags.slice(0, 3).map(tag => (
                          <span key={tag} className="px-2 py-0.5 bg-red-500/10 text-[#f87171] border border-red-500/20 rounded-full text-[10px] font-bold">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentStep === 4 && (
                <div className="space-y-6 text-center">
                  <div>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white">Meet Your 5 AI Agents</h2>
                    <p className="text-xs text-slate-400 mt-1">
                      These agents work in the background to analyze, recommend, review, and plan.
                    </p>
                  </div>

                  {/* Staggered Grid of 5 Agents */}
                  <div className="grid grid-cols-6 gap-3.5 text-left max-w-xl mx-auto">
                    {[
                      { name: 'Performance Agent', desc: 'Analyzes your strengths and weaknesses', icon: Brain, color: '#10b981', border: 'border-l-4 border-l-[#10b981]' },
                      { name: 'Practice Planner', desc: 'Builds your personalized weekly schedule', icon: Calendar, color: '#06b6d4', border: 'border-l-4 border-l-[#06b6d4]' },
                      { name: 'Problem Recommender', desc: 'Finds the perfect problems for you right now', icon: Sparkles, color: '#f59e0b', border: 'border-l-4 border-l-[#f59e0b]' },
                      { name: 'Code Review Agent', desc: 'Reviews your solutions and finds mistakes', icon: Code, color: '#aa00aa', border: 'border-l-4 border-l-[#aa00aa]' },
                      { name: 'Motivation Agent', desc: 'Tracks streaks and keeps you consistent', icon: Flame, color: '#ef4444', border: 'border-l-4 border-l-[#ef4444]' }
                    ].map((agent, idx) => {
                      const Icon = agent.icon;
                      return (
                        <div 
                          key={agent.name}
                          className={`card p-3.5 bg-[#0d1424] border border-[#1e2d45] rounded-xl flex items-start gap-3 shadow-md hover:scale-[1.01] transition-transform ${agent.border}`}
                          style={{
                            gridColumn: idx < 2 ? 'span 6 / span 6' : 'span 6 / span 6',
                            animation: `fadeInUp 0.4s ease-out both`,
                            animationDelay: `${idx * 0.1}s`
                          }}
                        >
                          <div className="p-1.5 rounded-lg bg-slate-900 border border-[#1e2d45]">
                            <Icon className="w-5 h-5" style={{ color: agent.color }} />
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-xs">{agent.name}</h4>
                            <p className="text-[10px] text-slate-400 mt-0.5">{agent.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed pt-2">
                    These agents work together every time you use the app. Your Coach page is your hub for all AI interactions.
                  </p>
                </div>
              )}

              {currentStep === 5 && (
                <div className="space-y-6 text-center">
                  {!showComplete ? (
                    <>
                      <div>
                        <h2 className="text-xl md:text-2xl font-extrabold text-white">Set Your First Rating Goal</h2>
                        <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                          Input your target rating and we will calculate the path to reach it.
                        </p>
                      </div>

                      {/* Interactive Goal Form */}
                      <form onSubmit={handleCalculateGoal} className="card p-5 bg-[#0d1424] border border-[#1e2d45] rounded-2xl max-w-sm mx-auto space-y-4 shadow-xl">
                        <div className="space-y-2">
                          <label className="text-left block text-xs font-semibold text-slate-400">Target Rating</label>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              placeholder="e.g. 1200"
                              min="800"
                              max="3500"
                              value={targetRating}
                              onChange={(e) => setTargetRating(e.target.value)}
                              className="flex-1 bg-slate-900 border border-[#1e2d45] text-white rounded-xl px-4 py-2 font-mono outline-none focus:border-[#10b981]"
                              required
                            />
                            <button
                              type="submit"
                              disabled={calculating || !targetRating}
                              className="px-4 py-2 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-extrabold text-xs hover:brightness-110 disabled:opacity-50 cursor-pointer"
                            >
                              {calculating ? 'Working...' : 'Calculate Path'}
                            </button>
                          </div>
                        </div>

                        {targetRating && (
                          <div className="flex items-center gap-2 justify-center text-xs">
                            <span className="text-slate-400">Target Rank:</span>
                            <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider ${getRankDetails(targetRating).badgeColor} ${getRankDetails(targetRating).color}`}>
                              {getRankDetails(targetRating).label}
                            </span>
                          </div>
                        )}

                        {goalError && (
                          <p className="text-[10px] text-red-400">{goalError}</p>
                        )}
                      </form>

                      <div>
                        <button 
                          onClick={() => {
                            setShowComplete(true);
                            triggerConfetti();
                          }}
                          className="text-xs font-semibold text-slate-400 hover:text-white transition-colors underline cursor-pointer"
                        >
                          Skip for now
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-6 py-4 animate-[fadeInScale_0.35s_ease-out_both]">
                      <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-lg animate-bounce">
                        <Check className="w-8 h-8" />
                      </div>
                      
                      <div className="space-y-2">
                        <h2 className="text-2xl font-extrabold text-white">You're All Set! 🎉</h2>
                        <p className="text-sm text-[#94a3b8] max-w-sm mx-auto">
                          Your personalized training dashboard and AI Coach are ready.
                        </p>
                      </div>

                      {prediction && (
                        <div className="p-4 bg-emerald-500/5 border border-emerald-500/25 rounded-2xl max-w-sm mx-auto space-y-1 shadow-md">
                          <p className="text-xs text-slate-350">
                            Target Rating: <strong className="text-emerald-400 font-mono">{targetRating || 1200}</strong>
                          </p>
                          <p className="text-xs text-slate-400">
                            Estimated Contests Needed: <strong className="text-emerald-400 font-mono">~{prediction.goalSetting?.contestsNeeded || 6} contests</strong>
                          </p>
                        </div>
                      )}

                      <div className="pt-4">
                        <button 
                          onClick={() => onComplete('dashboard')}
                          className="px-8 py-3.5 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-black text-sm hover:brightness-110 hover:scale-[1.02] transition-all flex items-center gap-2 mx-auto shadow-xl cursor-pointer animate-[pulse_2s_infinite]"
                        >
                          Go to My Dashboard &rarr;
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* ━━━━━━━━━━━━━━━━━━━━━━━━ TRACK B (EXPERIENCED) ━━━━━━━━━━━━━━━━━━━━━━━━ */
            <div>
              {currentStep === 1 && (
                <div className="text-center space-y-6">
                  <h2 className="text-2xl md:text-3xl font-extrabold text-white">
                    Welcome, <span className="gradient-text-emerald">{data.handle}</span> 👋
                  </h2>
                  
                  <div className="space-y-1">
                    <p className="text-sm text-slate-350">
                      You're a <span className="font-extrabold uppercase tracking-wider text-xs" style={{ color: getRankColorHex(data.rank) }}>{data.rank}</span>.
                    </p>
                    <p className="text-xs text-slate-400">
                      CP Coach is here to take you further. We've compiled your data:
                    </p>
                  </div>

                  {/* 3 Quick Stat Pills */}
                  <div className="flex justify-center gap-3 max-w-md mx-auto">
                    <div className="flex-1 bg-[#0d1424] border border-[#1e2d45] rounded-xl p-2.5 text-center shadow-md">
                      <span className="block text-lg font-bold text-white font-mono">{data.currentRating}</span>
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold">Rating</span>
                    </div>
                    <div className="flex-1 bg-[#0d1424] border border-[#1e2d45] rounded-xl p-2.5 text-center shadow-md">
                      <span className="block text-lg font-bold text-white font-mono">{data.totalSolved}</span>
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold">Solved</span>
                    </div>
                    <div className="flex-1 bg-[#0d1424] border border-[#1e2d45] rounded-xl p-2.5 text-center shadow-md">
                      <span className="block text-lg font-bold text-white font-mono">{data.streak}</span>
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold">Streak</span>
                    </div>
                  </div>

                  {/* Profile Insights */}
                  {data.keyInsights?.length > 0 && (
                    <div className="card p-5 bg-[#0d1424] border border-[#1e2d45] rounded-2xl max-w-md mx-auto text-left space-y-3 shadow-lg">
                      <h4 className="font-bold text-white text-xs flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        AI Profile Insights
                      </h4>
                      <ul className="space-y-2">
                        {data.keyInsights.slice(0, 3).map((insight, idx) => (
                          <li key={idx} className="text-xs text-slate-350 leading-relaxed flex items-start gap-2">
                            <span className="text-emerald-400 mt-0.5 shrink-0">&bull;</span>
                            <span>{insight}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-4">
                    <button 
                      onClick={handleNext}
                      className="px-8 py-3 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-extrabold text-sm hover:brightness-110 hover:scale-[1.02] transition-all flex items-center gap-2 mx-auto cursor-pointer"
                    >
                      Continue &rarr;
                    </button>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-6 text-center">
                  <div>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white">Your AI-Powered Features</h2>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Here's a spotlight of the advanced ML engines running in this app.
                    </p>
                  </div>

                  {/* Feature Spotlight Cards with Horizontal Scroll / Staggered list */}
                  <div className="flex flex-col gap-4 text-left max-w-md mx-auto">
                    {[
                      { 
                        title: 'Smart Recommendations', 
                        icon: Sparkles, 
                        color: 'border-l-4 border-l-[#10b981]',
                        iconColor: 'text-[#10b981]',
                        desc: 'Weighted scoring engine suggests problems matching your exact skill level and weak tags. Not random — personalized.',
                        btn: 'See Recommendations',
                        action: () => onComplete('recommendations')
                      },
                      { 
                        title: 'ML Rating Predictor', 
                        icon: TrendingUp, 
                        color: 'border-l-4 border-l-[#06b6d4]',
                        iconColor: 'text-[#06b6d4]',
                        desc: 'Gradient Boosting model trained on your contest history forecasts your next rating changes with confidence intervals.',
                        btn: 'View Prediction',
                        action: () => onComplete('prediction')
                      },
                      { 
                        title: 'AI Code Review', 
                        icon: Code, 
                        color: 'border-l-4 border-l-[#aa00aa]',
                        iconColor: 'text-[#aa00aa]',
                        desc: 'Gemini Pro analyzes your solutions for complexity issues, CP pitfalls (overflow, off-by-one), and optimization opportunities.',
                        btn: 'Try Code Review',
                        action: () => onComplete('review')
                      }
                    ].map((item, idx) => {
                      const Icon = item.icon;
                      return (
                        <div 
                          key={item.title} 
                          className={`card p-4 bg-[#0d1424] border border-[#1e2d45] rounded-xl space-y-3 shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all ${item.color}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="p-1 rounded bg-slate-900 border border-[#1e2d45]">
                              <Icon className={`w-4.5 h-4.5 ${item.iconColor}`} />
                            </div>
                            <h4 className="font-extrabold text-white text-sm">{item.title}</h4>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {item.desc}
                          </p>
                          <div className="text-right">
                            <button 
                              onClick={item.action}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:text-emerald-350 transition-colors bg-transparent border-0 p-0 cursor-pointer"
                            >
                              {item.btn} &rarr;
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6 text-center">
                  <div>
                    <h2 className="text-xl md:text-2xl font-extrabold text-white">Talk to Your AI Coach</h2>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Interact directly with your planner, recommender, and motivational agents.
                    </p>
                  </div>

                  {/* Mock Chat Preview */}
                  <div className="card p-4 bg-[#0d1424] border border-[#1e2d45] rounded-2xl max-w-md mx-auto space-y-3 flex flex-col shadow-inner text-left font-sans min-h-[220px] justify-end">
                    
                    {visibleBubbles >= 1 && (
                      <div className="self-end max-w-[85%] bg-emerald-500/10 border border-emerald-500/25 text-slate-200 text-xs px-3.5 py-2 rounded-2xl rounded-tr-none animate-[fadeInScale_0.3s_ease-out_both]">
                        What should I practice today?
                      </div>
                    )}

                    {visibleBubbles >= 2 && (
                      <div className="self-start max-w-[85%] bg-slate-900 border border-[#1e2d45] text-slate-300 text-xs px-3.5 py-2 rounded-2xl rounded-tl-none animate-[fadeInScale_0.3s_ease-out_both] flex items-start gap-2">
                        <div className="w-5 h-5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 font-bold text-[9px]">A</div>
                        <div>
                          Based on your weak <strong className="text-cyan-400 font-mono">dp</strong> skills and {data.currentRating} rating, I recommend starting with interval DP problems rated 1600–1700. Want me to generate your full week plan?
                        </div>
                      </div>
                    )}

                    {visibleBubbles >= 3 && (
                      <div className="self-end max-w-[85%] bg-emerald-500/10 border border-emerald-500/25 text-slate-200 text-xs px-3.5 py-2 rounded-2xl rounded-tr-none animate-[fadeInScale_0.3s_ease-out_both]">
                        Yes, generate my plan
                      </div>
                    )}

                    {visibleBubbles >= 4 && (
                      <div className="self-start max-w-[85%] bg-slate-900 border border-[#1e2d45] text-slate-300 text-xs px-3.5 py-2 rounded-2xl rounded-tl-none animate-[fadeInScale_0.3s_ease-out_both] flex items-start gap-2">
                        <div className="w-5 h-5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 font-bold text-[9px]">A</div>
                        <div>
                          Done! Your weekly plan is ready. Check the panel &rarr;
                        </div>
                      </div>
                    )}

                  </div>

                  <div className="pt-4 space-y-3 max-w-xs mx-auto">
                    <button 
                      onClick={() => onComplete('coach')}
                      className="w-full py-3 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-extrabold text-sm hover:brightness-110 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" /> Open My Coach &rarr;
                    </button>
                    
                    <button 
                      onClick={() => onComplete('dashboard')}
                      className="w-full text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer bg-transparent border-0"
                    >
                      Go to Dashboard instead
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* ─── Footer Controls ─── */}
      <footer className="relative z-10 max-w-5xl mx-auto w-full px-6 flex justify-between items-center mt-6">
        {/* Back Button */}
        {currentStep > 1 && (!showComplete || track === 'experienced') ? (
          <button 
            onClick={handleBack}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-400 hover:text-white rounded-lg border border-[#1e2d45] bg-[#0d1424] hover:bg-slate-900 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
        ) : (
          <div></div>
        )}

        {/* Next/Finish Button */}
        {/* For track A step 5: Next button is hidden, user must click target goal button / Skip for now */}
        {!(track === 'beginner' && currentStep === 5) && (
          <button 
            onClick={handleNext}
            className="flex items-center gap-1.5 px-5 py-2 text-xs font-extrabold text-[#0a0f1a] bg-[#10b981] hover:bg-[#34d399] rounded-lg shadow-md hover:scale-[1.02] transition-all cursor-pointer"
          >
            {currentStep === totalSteps ? 'Finish' : 'Next'} <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </footer>
    </div>
  );
}
