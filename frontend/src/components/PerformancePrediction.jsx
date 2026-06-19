import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Target, 
  ChevronDown, 
  Brain, 
  AlertTriangle,
  Sparkles,
  Info
} from 'lucide-react';

export default function PerformancePrediction({ 
  handle, 
  weakTags = [], 
  currentRating = 800, 
  predictionData = null, 
  predictionLoading = false, 
  predictionError = null,
  onCalculateGoal, 
  alwaysOpen
}) {
  const [isExpanded, setIsExpanded] = useState(alwaysOpen || false);
  const [horizon, setHorizon] = useState(10);
  const [targetInput, setTargetInput] = useState('');
  const [activeGoalData, setActiveGoalData] = useState(null);
  const [goalLoading, setGoalLoading] = useState(false);
  const [goalError, setGoalError] = useState(null);
  
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const loadingMessages = [
    "Training model on your contest history...",
    "Engineering features...",
    "Running forecast simulation...",
    "Assembling milestone roadmaps...",
    "Almost ready..."
  ];

  useEffect(() => {
    if (!predictionLoading && !goalLoading) return;
    const interval = setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % loadingMessages.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [predictionLoading, goalLoading]);

  useEffect(() => {
    if (horizon !== 10) {
      const handler = setTimeout(() => {
        onCalculateGoal(targetInput ? parseInt(targetInput, 10) : null, horizon);
      }, 800);
      return () => clearTimeout(handler);
    }
  }, [horizon]);

  const getRatingTextClass = (rating) => {
    if (!rating) return 'text-[#64748b]';
    if (rating < 1200) return 'text-[#10b981]'; 
    if (rating < 1600) return 'text-[#06b6d4]'; 
    if (rating < 1900) return 'text-[#8b5cf6]'; 
    if (rating < 2400) return 'text-[#f59e0b]'; 
    return 'text-[#ef4444]'; 
  };

  const getRankDetails = (val) => {
    const rating = parseInt(val, 10);
    if (isNaN(rating) || rating <= 0) return { label: '', color: 'text-[#64748b]' };
    if (rating < 1200) return { label: 'Newbie', color: 'text-[#94a3b8]' };
    if (rating < 1400) return { label: 'Pupil', color: 'text-[#10b981]' };
    if (rating < 1600) return { label: 'Specialist', color: 'text-[#06b6d4]' };
    if (rating < 1900) return { label: 'Expert', color: 'text-[#3b82f6]' };
    if (rating < 2200) return { label: 'Candidate Master', color: 'text-[#8b5cf6]' };
    if (rating < 2400) return { label: 'Master', color: 'text-[#f59e0b]' };
    return { label: 'Grandmaster', color: 'text-[#ef4444]' };
  };

  const currentRank = getRankDetails(currentRating);
  const targetRank = getRankDetails(targetInput);

  const handleCalculateGoal = async (e) => {
    e.preventDefault();
    const ratingVal = parseInt(targetInput, 10);
    if (isNaN(ratingVal) || ratingVal < 0 || ratingVal > 4000) return;

    setGoalLoading(true);
    setGoalError(null);
    try {
      const result = await onCalculateGoal(ratingVal, horizon);
      setActiveGoalData(result);
    } catch (err) {
      setGoalError(err.message);
    } finally {
      setGoalLoading(false);
    }
  };

  const nextContest = predictionData?.nextContest || {};
  const forecastList = predictionData?.forecast || [];
  const modelInfo = predictionData?.modelInfo || {};
  
  const horizonIndex = Math.min(horizon - 1, forecastList.length - 1);
  const horizonPoint = forecastList[horizonIndex] || {};
  const horizonRating = horizonPoint.predictedRating || currentRating;
  const horizonDelta = horizonRating - currentRating;

  const getRankMilestonesPassed = (start, end) => {
    const milestones = [
      { rating: 1200, label: 'Pupil', color: 'bg-[#10b981]' },
      { rating: 1400, label: 'Specialist', color: 'bg-[#06b6d4]' },
      { rating: 1600, label: 'Expert', color: 'bg-[#3b82f6]' },
      { rating: 1900, label: 'CM', color: 'bg-[#8b5cf6]' },
      { rating: 2200, label: 'Master', color: 'bg-[#f59e0b]' },
      { rating: 2400, label: 'GM', color: 'bg-[#ef4444]' }
    ];
    return milestones.filter(m => m.rating > start && m.rating <= end);
  };

  const milestonesPassed = activeGoalData?.goalSetting?.reachable === false || activeGoalData?.goalSetting?.reachable 
    ? getRankMilestonesPassed(currentRating, targetInput) 
    : [];

  const goalSettingInfo = activeGoalData?.goalSetting || predictionData?.goalSetting || {};

  const renderErrorState = (err) => {
    if (err.includes('at least 1 rated contest')) return "Participate in at least one rated contest to unlock predictions.";
    if (err.includes('timed out')) return "Prediction took too long. Please try again.";
    if (err.includes('Python') || err.includes('executable')) return "ML service unavailable. Ensure Python is configured.";
    return "Prediction failed. Please try again.";
  };

  return (
    <div className="w-full">
      {/* Collapsible Header */}
      {!alwaysOpen && (
        <div 
          onClick={() => setIsExpanded(!isExpanded)}
          className={`flex items-center justify-between bg-[#0d1424] border border-[#1e2d45] px-5 py-4 cursor-pointer hover:bg-[#111827] hover:border-[#243450] transition-colors ${
            isExpanded ? 'rounded-t-xl border-b-[#111827]' : 'rounded-xl'
          }`}
          style={{ borderLeftWidth: '3px', borderLeftColor: '#f59e0b' }}
        >
          <div className="flex items-center gap-3">
            <TrendingUp className="w-5 h-5 text-[#f59e0b]" />
            <div>
              <h3 className="text-[16px] font-semibold text-white">Performance Prediction</h3>
              <p className="text-[12px] text-[#64748b]">ML-powered rating forecast and custom milestone roadmaps</p>
            </div>
          </div>
          <ChevronDown 
            className={`w-5 h-5 text-[#64748b] transition-transform duration-250 ${isExpanded ? 'rotate-180' : ''}`} 
          />
        </div>
      )}

      {/* Content Area */}
      <div 
        className={`bg-[#0a0f1a] border border-[#1e2d45] ${!alwaysOpen ? 'border-t-0 rounded-b-xl' : 'rounded-xl'} overflow-hidden transition-all duration-300 ${
          (isExpanded || alwaysOpen) ? 'max-h-[3000px] opacity-100' : 'max-h-0 opacity-0 border-transparent'
        }`}
      >
        <div className="p-6 space-y-6">
          
          {(predictionLoading || goalLoading) ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="relative w-8 h-8">
                <div className="absolute inset-0 rounded-full border-2 border-[rgba(245,158,11,0.2)]"></div>
                <div className="absolute inset-0 rounded-full border-2 border-t-[#f59e0b] animate-spin"></div>
              </div>
              <p className="text-[13px] text-[#94a3b8] font-medium animate-pulse">
                {loadingMessages[loadingMsgIdx]}
              </p>
            </div>
          ) : (predictionError || goalError) ? (
            <div className="p-4 rounded-xl bg-[rgba(239,68,68,0.05)] border border-[rgba(239,68,68,0.2)] text-[13px] text-[#ef4444] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5" />
              <div>
                <span className="font-bold block">System Status</span>
                {renderErrorState(predictionError || goalError)}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Left Column (Predictions) */}
              <div className="space-y-4">
                
                {/* Next Contest Card */}
                <div className="bg-[#111827] border border-[#1e2d45] rounded-xl p-5 flex items-center justify-between gap-4 transition-colors hover:border-[#243450]">
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#64748b] font-bold uppercase tracking-wider">Next Contest Forecast</span>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-3xl font-mono font-black ${nextContest.predictedDelta >= 0 ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
                        {nextContest.predictedDelta >= 0 ? `+${nextContest.predictedDelta}` : nextContest.predictedDelta}
                      </span>
                      <span className="text-[12px] text-[#64748b]">
                        (Predicted new: <strong className="text-white font-mono">{nextContest.predictedRating}</strong>)
                      </span>
                    </div>
                    <p className="text-[11px] text-[#475569]">Based on your last {modelInfo.trainedOn + modelInfo.heldOut} contest performances</p>
                  </div>
                  
                  <div className="text-right space-y-1">
                    <span className="text-[11px] text-[#64748b] font-bold uppercase tracking-wider block">Confidence</span>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#1e2d45] bg-[#0d1424]">
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        nextContest.confidence === 'high' ? 'bg-[#10b981]' :
                        nextContest.confidence === 'medium' ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'
                      }`}></span>
                      <span className={
                        nextContest.confidence === 'high' ? 'text-[#10b981]' :
                        nextContest.confidence === 'medium' ? 'text-[#f59e0b]' : 'text-[#ef4444]'
                      }>{nextContest.confidence}</span>
                    </div>
                  </div>
                </div>

                {/* Horizon Forecast Slider Card */}
                <div className="bg-[#111827] border border-[#1e2d45] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] text-[#64748b] font-bold uppercase tracking-wider block mb-1">N-Contest Projection</span>
                      <span className="text-[14px] font-semibold text-white">
                        Rating after {horizon} contests: <span className={`font-mono font-extrabold ml-1 ${getRatingTextClass(horizonRating)}`}>{horizonRating}</span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2">
                    <div className="flex justify-between items-center text-[11px] text-[#64748b] font-semibold">
                      <span>5 contests</span>
                      <span>20 contests</span>
                    </div>
                    <input 
                      type="range"
                      min={5}
                      max={20}
                      value={horizon}
                      onChange={(e) => setHorizon(parseInt(e.target.value, 10))}
                      className="w-full h-1.5 bg-[#0d1424] rounded-lg appearance-none cursor-pointer accent-[#f59e0b]"
                    />
                  </div>

                  <div className="flex justify-between gap-4 pt-3 mt-2 border-t border-[#1e2d45] text-[12px]">
                    <div>
                      <span className="text-[#64748b] block text-[10px] uppercase font-bold mb-1">Cumulative Delta</span>
                      <span className={`font-mono font-bold ${horizonDelta >= 0 ? 'text-[#10b981]' : 'text-[#ef4444]'}`}>
                        {horizonDelta >= 0 ? `+${horizonDelta}` : horizonDelta}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#64748b] block text-[10px] uppercase font-bold mb-1">Expected Range</span>
                      <span className="font-mono font-semibold text-white">
                        {horizonPoint.lowerBound || currentRating} – {horizonPoint.upperBound || currentRating}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Model statistics Card */}
                <div className="bg-[#0d1424] border border-[#1e2d45] rounded-xl p-5 flex items-start gap-3">
                  <Brain className="w-4 h-4 text-[#475569] mt-0.5" />
                  <div className="space-y-1 text-[12px] w-full">
                    <span className="font-bold text-white">Model Info</span>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-[#64748b]">
                      <span>Algorithm: <strong className="text-white capitalize">{modelInfo.type?.replace('_', ' ')}</strong></span>
                      <span>Standard Error: <strong className="text-white font-mono">±{modelInfo.stdError?.toFixed(1) || '80.0'} pts</strong></span>
                    </div>
                    <p className="text-[11px] text-[#475569] italic mt-2 flex items-center gap-1">
                      <Info className="w-3 h-3 text-[#475569]" />
                      Forecast uncertainty increases with timeline distance.
                    </p>
                  </div>
                </div>

              </div>

              {/* Right Column (Goal Setting Panel) */}
              <div className="space-y-4">
                
                {/* Goal Form Card */}
                <div className="bg-[#111827] border border-[#1e2d45] rounded-xl p-5 space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4 text-[#f59e0b]" />
                    <h4 className="text-[14px] font-bold text-white">
                      Set a Rating Goal
                    </h4>
                  </div>

                  <form onSubmit={handleCalculateGoal} className="flex gap-2">
                    <div className="relative flex-1">
                      <input 
                        type="number"
                        placeholder="e.g. 1600"
                        min={0}
                        max={4000}
                        value={targetInput}
                        onChange={(e) => setTargetInput(e.target.value)}
                        className="w-full bg-[#0d1424] border border-[#1e2d45] rounded-lg px-3 py-2 text-[13px] font-medium text-white focus:border-[#10b981] focus:outline-none transition-colors"
                        required
                      />
                      {targetInput && (
                        <span className={`absolute right-3 top-2.5 text-[10px] font-extrabold uppercase ${targetRank.color}`}>
                          {targetRank.label}
                        </span>
                      )}
                    </div>
                    <button 
                      type="submit"
                      className="bg-[#10b981] hover:bg-[#059669] text-[#0a0f1a] text-[13px] font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                    >
                      Calculate
                    </button>
                  </form>

                  {/* Goal calculations result display */}
                  {goalSettingInfo.targetRating && (
                    <div className="space-y-4 pt-4 mt-2 border-t border-[#1e2d45]">
                      {goalSettingInfo.alreadyReached ? (
                        <div className="p-3 rounded-lg bg-[rgba(16,185,129,0.05)] text-[12px] text-[#10b981] font-medium text-center border border-[rgba(16,185,129,0.1)]">
                          🎉 You've already reached this rating! Set a higher goal.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex gap-4 text-[12px]">
                            <div className="flex-1 bg-[#0d1424] border border-[#1e2d45] rounded-lg p-3 text-center">
                              <span className="text-[10px] text-[#64748b] font-bold uppercase tracking-wider block mb-1">Est. Contests</span>
                              <span className="text-xl font-mono font-black text-[#10b981]">{goalSettingInfo.estimatedContests || 'N/A'}</span>
                            </div>
                            <div className="flex-1 bg-[#0d1424] border border-[#1e2d45] rounded-lg p-3 text-center">
                              <span className="text-[10px] text-[#64748b] font-bold uppercase tracking-wider block mb-1">Est. Timeline</span>
                              <span className="text-xl font-mono font-black text-white">
                                {goalSettingInfo.weekEstimate ? `~${goalSettingInfo.weekEstimate} wks` : 'N/A'}
                              </span>
                            </div>
                          </div>

                          {goalSettingInfo.estimatedContests > 50 && (
                            <div className="text-[11px] text-[#f59e0b] leading-relaxed italic">
                              Note: This is a long-term goal. Focus on consistent practice and gradual improvement.
                            </div>
                          )}

                          <div className="space-y-1.5 pt-2">
                            <div className="flex justify-between items-center text-[11px] font-medium text-[#64748b]">
                              <span>Now: <span className="font-mono text-white">{currentRating}</span></span>
                              <span>Target: <span className="font-mono text-white">{goalSettingInfo.targetRating}</span></span>
                            </div>
                            
                            <div className="relative w-full h-2 bg-[#0d1424] rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-[#06b6d4] to-[#10b981] rounded-full transition-all duration-500"
                                style={{ 
                                  width: `${Math.min(100, Math.max(5, (currentRating / goalSettingInfo.targetRating) * 100))}%` 
                                }}
                              ></div>
                              
                              {milestonesPassed.map((m) => {
                                const pos = (m.rating / goalSettingInfo.targetRating) * 100;
                                if (pos >= 100) return null;
                                return (
                                  <div 
                                    key={m.rating}
                                    className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_4px_rgba(255,255,255,0.5)]"
                                    style={{ left: `${pos}%` }}
                                    title={`Milestone: ${m.label} (${m.rating})`}
                                  ></div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Practice roadmap card */}
                {goalSettingInfo.roadmap && goalSettingInfo.roadmap.length > 0 && !goalSettingInfo.alreadyReached && (
                  <div className="bg-[#0d1424] border border-[#1e2d45] hover:border-[rgba(16,185,129,0.3)] transition-colors rounded-xl p-5 space-y-4 group">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-full bg-[rgba(16,185,129,0.1)] border border-[rgba(16,185,129,0.2)] flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-[#10b981]" style={{ filter: 'drop-shadow(0 0 4px rgba(16,185,129,0.5))' }} />
                      </div>
                      <h5 className="text-[14px] font-bold text-white">
                        Forecast Path to {goalSettingInfo.targetRating}
                      </h5>
                    </div>

                    <div className="space-y-4">
                      {goalSettingInfo.roadmap.map((phase, idx) => (
                        <div key={idx} className="space-y-2">
                          <div>
                            <span className="text-[12px] font-bold text-[#10b981] block">{phase.phaseName}</span>
                            <p className="text-[11px] text-[#64748b] mt-0.5">{phase.description}</p>
                          </div>

                          <div className="space-y-1.5 mt-2">
                            {phase.problems && phase.problems.length > 0 ? (
                              phase.problems.map((p, pIdx) => (
                                <div key={pIdx} className="flex items-center justify-between gap-3 text-[12px] py-1">
                                  <a 
                                    href={p.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-[#94a3b8] hover:text-[#10b981] transition-colors truncate flex-1 flex items-center gap-1.5 group/link"
                                  >
                                    <span className="font-mono text-[#475569]">{p.contestId}{p.index}</span> 
                                    <span className="group-hover/link:underline">{p.name}</span>
                                  </a>
                                  <span className={`font-mono font-semibold flex-shrink-0 ${getRatingTextClass(p.rating)}`}>
                                    {p.rating}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <p className="text-[11px] text-[#475569] italic">No recommended unsolved problems in range.</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
