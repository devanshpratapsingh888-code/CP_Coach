import React, { useState, useEffect, useRef } from 'react';
import { 
  Terminal, Code, Clipboard, Sparkles, ChevronDown, AlertCircle, 
  CheckCircle, XCircle, Info, ShieldAlert, Award,
  RefreshCw, ExternalLink, Check
} from 'lucide-react';
import { fetchSubmissionMeta, analyzeCode } from '../utils/api';

export default function CodeReview({ handle, alwaysOpen }) {
  const [isOpen, setIsOpen] = useState(alwaysOpen || false);
  const [activeTab, setActiveTab] = useState('paste'); 
  
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('C++17');
  const [problemName, setProblemName] = useState('');
  const [problemTags, setProblemTags] = useState('');
  const [problemRating, setProblemRating] = useState('');
  const [verdict, setVerdict] = useState('Accepted');

  const [submissionId, setSubmissionId] = useState('');
  const [fetchNotice, setFetchNotice] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingMessageIdx, setLoadingMessageIdx] = useState(0);
  const [error, setError] = useState(null);
  const [reviewResult, setReviewResult] = useState(null);
  
  // For copying code
  const [copiedCode, setCopiedCode] = useState(null);

  const loadingMessages = [
    "Checking time complexity...",
    "Detecting CP patterns...",
    "Scanning for common pitfalls...",
    "Generating feedback..."
  ];

  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => {
        setLoadingMessageIdx(prev => (prev + 1) % loadingMessages.length);
      }, 1500);
    } else {
      setLoadingMessageIdx(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleFetchSubmission = async (e) => {
    e.preventDefault();
    if (!submissionId.trim()) return;

    setLoading(true);
    setError(null);
    setFetchNotice(null);

    try {
      const data = await fetchSubmissionMeta(handle, submissionId.trim());

      setProblemName(data.problemName || '');
      setProblemTags(data.tags ? data.tags.join(', ') : '');
      setProblemRating(data.rating || '');
      setLanguage(data.language || 'C++17');
      
      if (data.verdict === 'OK') setVerdict('Accepted');
      else if (data.verdict === 'WRONG_ANSWER') setVerdict('Wrong Answer');
      else if (data.verdict === 'TIME_LIMIT_EXCEEDED') setVerdict('Time Limit');
      else if (data.verdict === 'MEMORY_LIMIT_EXCEEDED') setVerdict('Memory Limit');
      else if (data.verdict === 'RUNTIME_ERROR') setVerdict('Runtime Error');
      else setVerdict('Not submitted');

      setFetchNotice("Source code isn't available via API. Please paste your solution below — contest details have been pre-filled.");
      setActiveTab('paste');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (code.length < 10) {
      setError("Please paste a complete solution (min 10 characters).");
      return;
    }
    if (code.length > 10000) {
      setError("Code exceeds maximum limit of 10,000 characters.");
      return;
    }

    setLoading(true);
    setError(null);
    setReviewResult(null);

    const tagsArray = problemTags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const payload = {
      code,
      language,
      problemName,
      problemTags: tagsArray,
      problemRating: parseInt(problemRating, 10) || 0,
      verdict
    };

    try {
      const data = await analyzeCode(payload);
      setReviewResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getVerdictBadge = (v) => {
    if (v === 'GOOD') return <span className="bg-[rgba(16,185,129,0.1)] text-[#10b981] px-2.5 py-0.5 rounded font-black text-[12px] border border-[rgba(16,185,129,0.2)]">GOOD</span>;
    if (v === 'NEEDS_WORK') return <span className="bg-[rgba(245,158,11,0.1)] text-[#f59e0b] px-2.5 py-0.5 rounded font-black text-[12px] border border-[rgba(245,158,11,0.2)]">NEEDS WORK</span>;
    return <span className="bg-[rgba(239,68,68,0.1)] text-[#ef4444] px-2.5 py-0.5 rounded font-black text-[12px] border border-[rgba(239,68,68,0.2)]">CRITICAL ISSUES</span>;
  };

  const pitfallLabels = {
    integer_overflow: "Integer Overflow",
    wrong_modulo: "Wrong Modulo",
    uninitialized_var: "Uninitialized Variables",
    off_by_one: "Off-by-One Errors",
    precision_error: "Precision Float Errors",
    stack_overflow: "Stack Overflow (Recursion)",
    other: "Other Pitfalls"
  };

  const handleCopyCode = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Used for width animation of readability bar
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (reviewResult) {
      setTimeout(() => setMounted(true), 100);
    } else {
      setMounted(false);
    }
  }, [reviewResult]);

  const getReadabilityColor = (score) => {
    if (score <= 4) return 'bg-[#ef4444]';
    if (score <= 7) return 'bg-[#f59e0b]';
    return 'bg-[#10b981]';
  };

  return (
    <div className="w-full">
      {/* Collapsible Header */}
      {!alwaysOpen && (
        <div 
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center justify-between bg-[#0d1424] border border-[#1e2d45] px-5 py-4 cursor-pointer hover:bg-[#111827] hover:border-[#243450] transition-colors ${
            isOpen ? 'rounded-t-xl border-b-[#111827]' : 'rounded-xl'
          }`}
          style={{ borderLeftWidth: '3px', borderLeftColor: '#8b5cf6' }}
        >
          <div className="flex items-center gap-3">
            <Terminal className="w-5 h-5 text-[#8b5cf6]" />
            <div>
              <h3 className="text-[16px] font-semibold text-white">AI Code Review</h3>
              <p className="text-[12px] text-[#64748b]">Get instant feedback on algorithms & solutions</p>
            </div>
          </div>
          <ChevronDown 
            className={`w-5 h-5 text-[#64748b] transition-transform duration-250 ${isOpen ? 'rotate-180' : ''}`} 
          />
        </div>
      )}

      {/* Content Area */}
      <div 
        className={`bg-[#0a0f1a] border border-[#1e2d45] ${!alwaysOpen ? 'border-t-0 rounded-b-xl' : 'rounded-xl'} overflow-hidden transition-all duration-300 ${
          (isOpen || alwaysOpen) ? 'max-h-[5000px] opacity-100' : 'max-h-0 opacity-0 border-transparent'
        }`}
      >
        <div className="p-6 space-y-6">
          
          <div className="flex gap-2 border-b border-[#1e2d45] pb-3">
            <button
              onClick={() => { setActiveTab('paste'); setError(null); }}
              className={`pb-2 px-3 text-[13px] font-bold transition-all relative ${
                activeTab === 'paste' 
                  ? 'text-[#8b5cf6] font-extrabold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#8b5cf6]'
                  : 'text-[#64748b] hover:text-[#94a3b8]'
              }`}
            >
              Paste Code
            </button>
            <button
              onClick={() => { setActiveTab('fetch'); setError(null); }}
              className={`pb-2 px-3 text-[13px] font-bold transition-all relative ${
                activeTab === 'fetch' 
                  ? 'text-[#8b5cf6] font-extrabold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#8b5cf6]'
                  : 'text-[#64748b] hover:text-[#94a3b8]'
              }`}
            >
              By Submission ID
            </button>
          </div>

          {activeTab === 'paste' ? (
            <form onSubmit={handleAnalyze} className="space-y-4">
              
              {fetchNotice && (
                <div className="flex items-start gap-2.5 bg-[rgba(16,185,129,0.05)] border border-[rgba(16,185,129,0.1)] p-3 rounded-xl text-[12px] text-[#10b981]">
                  <Info className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
                  <span>{fetchNotice}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-[#64748b] uppercase tracking-wide">Source Code</label>
                <textarea
                  placeholder="Paste your C++, Python, or Java solution here..."
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={loading}
                  className="w-full bg-[#0d1424] border border-[#1e2d45] focus:border-[#8b5cf6] rounded-xl p-4 font-mono text-[13px] text-white focus:outline-none min-h-[220px] resize-y transition-colors"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748b] uppercase tracking-wide">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    disabled={loading}
                    className="w-full bg-[#111827] border border-[#1e2d45] focus:border-[#8b5cf6] rounded-xl px-3 py-2 text-[13px] font-semibold text-white focus:outline-none"
                  >
                    <option value="C++17">C++17</option>
                    <option value="C++14">C++14</option>
                    <option value="Python 3">Python 3</option>
                    <option value="PyPy 3">PyPy 3</option>
                    <option value="Java 17">Java 17</option>
                    <option value="Kotlin">Kotlin</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748b] uppercase tracking-wide">Verdict</label>
                  <select
                    value={verdict}
                    onChange={(e) => setVerdict(e.target.value)}
                    disabled={loading}
                    className="w-full bg-[#111827] border border-[#1e2d45] focus:border-[#8b5cf6] rounded-xl px-3 py-2 text-[13px] font-semibold text-white focus:outline-none"
                  >
                    <option value="Accepted">Accepted</option>
                    <option value="Wrong Answer">Wrong Answer</option>
                    <option value="Time Limit">Time Limit Exceeded</option>
                    <option value="Memory Limit">Memory Limit Exceeded</option>
                    <option value="Runtime Error">Runtime Error</option>
                    <option value="Not submitted">Not Submitted</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748b] uppercase tracking-wide">Problem Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Theatre Square"
                    value={problemName}
                    onChange={(e) => setProblemName(e.target.value)}
                    disabled={loading}
                    className="w-full bg-[#111827] border border-[#1e2d45] focus:border-[#8b5cf6] rounded-xl px-3 py-2 text-[13px] font-semibold text-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748b] uppercase tracking-wide">Tags (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. dp, math, greedy"
                    value={problemTags}
                    onChange={(e) => setProblemTags(e.target.value)}
                    disabled={loading}
                    className="w-full bg-[#111827] border border-[#1e2d45] focus:border-[#8b5cf6] rounded-xl px-3 py-2 text-[13px] font-semibold text-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#64748b] uppercase tracking-wide">Rating (Optional)</label>
                  <input
                    type="number"
                    placeholder="e.g. 1600"
                    value={problemRating}
                    onChange={(e) => setProblemRating(e.target.value)}
                    disabled={loading}
                    className="w-full bg-[#111827] border border-[#1e2d45] focus:border-[#8b5cf6] rounded-xl px-3 py-2 text-[13px] font-semibold text-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !code.trim()}
                className="w-full bg-gradient-to-br from-[#6d28d9] to-[#8b5cf6] disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl text-sm transition-all hover:scale-[1.01] hover:brightness-110 flex items-center justify-center gap-2 mt-4"
              >
                <Code className="w-4 h-4" />
                <span>Analyze Code</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleFetchSubmission} className="space-y-4 max-w-md">
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-[#64748b] uppercase tracking-wide">Submission ID</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. 234567890"
                    value={submissionId}
                    onChange={(e) => setSubmissionId(e.target.value)}
                    disabled={loading}
                    className="flex-1 bg-[#111827] border border-[#1e2d45] focus:border-[#8b5cf6] rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white focus:outline-none"
                    required
                  />
                  <button
                    type="submit"
                    disabled={loading || !submissionId.trim()}
                    className="bg-[#8b5cf6] hover:bg-[#7c3aed] disabled:opacity-50 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    Fetch
                  </button>
                </div>
                <p className="text-[11px] text-[#475569]">
                  Find this ID in the URL of your submission details page on Codeforces
                </p>
              </div>
            </form>
          )}

          {error && (
            <div className="flex items-start gap-2.5 bg-[rgba(239,68,68,0.05)] border border-[rgba(239,68,68,0.2)] p-4 rounded-xl text-[13px] text-[#ef4444]">
              <AlertCircle className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Analysis Failed</p>
                <p className="mt-0.5 text-[#fca5a5]">{error}</p>
              </div>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-10 space-y-3">
              <RefreshCw className="w-8 h-8 text-[#8b5cf6] animate-spin" />
              <p className="text-sm font-semibold text-[#94a3b8] animate-pulse">
                {loadingMessages[loadingMessageIdx]}
              </p>
            </div>
          )}

          {!loading && reviewResult && (
            <div className="border-t border-[#1e2d45] pt-6 space-y-6">
              
              {/* Summary Bar */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-[#64748b] font-bold uppercase tracking-wider">Coach Verdict:</span>
                    {getVerdictBadge(reviewResult.verdict)}
                  </div>
                  <p className="text-[14px] text-[#e2e8f0] font-medium leading-relaxed">
                    {reviewResult.summary}
                  </p>
                </div>

                <div className="bg-[#0d1424] border border-[#1e2d45] p-4 rounded-xl min-w-[180px]">
                  <span className="text-[11px] text-[#64748b] uppercase font-black tracking-wider block mb-2">Readability: {reviewResult.readability?.score}/10</span>
                  <div className="w-full bg-[#1e2d45] h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-[800ms] ease-out ${getReadabilityColor(reviewResult.readability?.score)}`} 
                      style={{ width: mounted ? `${(reviewResult.readability?.score || 0) * 10}%` : '0%' }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Complexity */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl">
                <h4 className="text-[12px] font-bold text-[#94a3b8] uppercase tracking-widest mb-4 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#8b5cf6]" />
                  <span>Complexity Milestones</span>
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                  <div className="bg-[#0d1424] border border-[#1e2d45] p-4 rounded-xl text-center">
                    <span className="block text-[11px] text-[#64748b] uppercase font-bold">Time Complexity</span>
                    <code className="text-[14px] font-black text-[#8b5cf6] block mt-1">{reviewResult.complexity?.time}</code>
                  </div>

                  <div className="bg-[#0d1424] border border-[#1e2d45] p-4 rounded-xl text-center">
                    <span className="block text-[11px] text-[#64748b] uppercase font-bold">Space Complexity</span>
                    <code className="text-[14px] font-black text-[#8b5cf6] block mt-1">{reviewResult.complexity?.space}</code>
                  </div>

                  <div className="bg-[#0d1424] border border-[#1e2d45] p-4 rounded-xl text-center flex flex-col items-center justify-center">
                    <span className="block text-[11px] text-[#64748b] uppercase font-bold mb-1">Optimal Solution?</span>
                    {reviewResult.complexity?.isOptimal ? (
                      <div className="flex items-center gap-1 text-[#10b981] text-[13px] font-bold">
                        <CheckCircle className="w-4 h-4" />
                        <span>Optimal</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-1 text-[#ef4444] text-[13px] font-bold">
                          <XCircle className="w-4 h-4" />
                          <span>Not Optimal</span>
                        </div>
                        {reviewResult.complexity?.optimalWouldBe && (
                          <span className="text-[11px] text-[#f59e0b] mt-1">
                            Target: {reviewResult.complexity.optimalWouldBe}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Issues */}
              {reviewResult.issues && reviewResult.issues.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-[12px] font-bold text-[#94a3b8] uppercase tracking-widest flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-[#ef4444]" />
                    <span>Identified Issues ({reviewResult.issues.length})</span>
                  </h4>
                  
                  <div className="flex flex-col gap-3">
                    {['critical', 'warning', 'suggestion'].map(sev => {
                      const filtered = reviewResult.issues.filter(i => i.severity === sev);
                      return filtered.map((issue, idx) => {
                        const styleClass = {
                          critical: 'border-l-[3px] border-l-[#ef4444] bg-[rgba(239,68,68,0.04)] border border-[#1e2d45]',
                          warning: 'border-l-[3px] border-l-[#f59e0b] bg-[rgba(245,158,11,0.04)] border border-[#1e2d45]',
                          suggestion: 'border-l-[3px] border-l-[#06b6d4] bg-[rgba(6,182,212,0.04)] border border-[#1e2d45]'
                        }[sev];
                        
                        const badgeClass = {
                          critical: 'bg-[rgba(239,68,68,0.1)] text-[#ef4444]',
                          warning: 'bg-[rgba(245,158,11,0.1)] text-[#f59e0b]',
                          suggestion: 'bg-[rgba(6,182,212,0.1)] text-[#06b6d4]'
                        }[sev];

                        return (
                          <div 
                            key={`${sev}-${idx}`} 
                            className={`rounded-r-xl p-4 space-y-3 transition-transform duration-250 hover:scale-[1.01] ${styleClass}`}
                          >
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-wider ${badgeClass}`}>
                                  {sev}
                                </span>
                                <span className="text-[10px] bg-[#111827] text-[#94a3b8] border border-[#1e2d45] px-2 py-0.5 rounded uppercase tracking-widest">
                                  {issue.category}
                                </span>
                              </div>
                              {issue.lineHint && (
                                <span className="text-[11px] text-[#64748b] font-semibold">
                                  Line hint: {issue.lineHint}
                                </span>
                              )}
                            </div>

                            <div>
                              <h5 className="text-[14px] font-bold text-white">{issue.title}</h5>
                              <p className="text-[13px] text-[#94a3b8] mt-1 leading-relaxed">{issue.description}</p>
                            </div>

                            {issue.fix && (
                              <div className="space-y-1 relative group mt-2">
                                <span className="text-[10px] text-[#64748b] uppercase font-black tracking-wide">Suggested Fix</span>
                                <div className="relative">
                                  <pre className="bg-[#0a0f1a] border border-[#1e2d45] rounded-lg p-3 text-[13px] font-mono text-[#e2e8f0] overflow-x-auto">
                                    {issue.fix}
                                  </pre>
                                  <button
                                    onClick={() => handleCopyCode(issue.fix)}
                                    className="absolute top-2 right-2 p-1.5 rounded-md bg-[#111827] border border-[#1e2d45] text-[#94a3b8] hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    {copiedCode === issue.fix ? <Check className="w-3.5 h-3.5 text-[#10b981]" /> : <Clipboard className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      });
                    })}
                  </div>
                </div>
              )}

              {/* Pitfalls */}
              <div className="bg-[#111827] border border-[#1e2d45] p-5 rounded-2xl">
                <h4 className="text-[12px] font-bold text-[#94a3b8] uppercase tracking-widest mb-4">
                  🚨 CP Safety Checklists
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {Object.keys(pitfallLabels).map(key => {
                    const foundItem = reviewResult.cpPitfalls?.find(p => p.type === key) || { found: false, detail: null };
                    return (
                      <div 
                        key={key} 
                        className="flex items-start gap-3 p-3 rounded-xl bg-[#0d1424] border border-[#1e2d45]"
                      >
                        {foundItem.found ? (
                          <XCircle className="w-5 h-5 text-[#ef4444] flex-shrink-0 mt-0.5" style={{ filter: 'drop-shadow(0 0 8px rgba(239,68,68,0.4))' }} />
                        ) : (
                          <CheckCircle className="w-5 h-5 text-[#10b981] flex-shrink-0 mt-0.5 animate-bounce" style={{ animationDuration: '3s' }} />
                        )}
                        <div className="min-w-0">
                          <span className="text-[13px] font-bold text-white block">
                            {pitfallLabels[key]}
                          </span>
                          {foundItem.found && foundItem.detail && (
                            <span className="text-[11px] text-[#f87171] leading-normal block mt-1">
                              {foundItem.detail}
                            </span>
                          )}
                          {!foundItem.found && (
                            <span className="text-[11px] text-[#64748b] mt-0.5 block">
                              Clear (No issues detected)
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Alternative Approach */}
              {reviewResult.optimizedApproach && (
                <div className="bg-[rgba(6,182,212,0.05)] border border-[rgba(6,182,212,0.15)] p-5 rounded-2xl">
                  <h4 className="text-[12px] font-black uppercase text-[#06b6d4] tracking-wider flex items-center gap-1.5 mb-2">
                    <Info className="w-4.5 h-4.5" />
                    <span>Alternative Optimized Approach</span>
                  </h4>
                  <p className="text-[14px] text-[#e2e8f0] leading-relaxed font-medium">
                    {reviewResult.optimizedApproach}
                  </p>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
