import React, { useState } from 'react';
import { Terminal, Users, Sparkles, ArrowRight, BarChart2, Calendar, TrendingUp } from 'lucide-react';
import { useInView } from '../hooks/useInView';

export default function Landing({ onAnalyze, onCompare, loading }) {
  const [activeTab, setActiveTab] = useState('single');
  const [handle, setHandle] = useState('');
  const [handle1, setHandle1] = useState('');
  const [handle2, setHandle2] = useState('');

  const [featuresRef, featuresInView] = useInView(0.1);
  const [timelineRef, timelineInView] = useInView(0.1);

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    if (handle.trim()) {
      onAnalyze(handle.trim());
    }
  };

  const handleCompareSubmit = (e) => {
    e.preventDefault();
    if (handle1.trim() && handle2.trim()) {
      onCompare(handle1.trim(), handle2.trim());
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-[#0a0f1a] overflow-hidden font-sans">
      
      {/* ─── Hero Section ─── */}
      <section className="relative w-full min-h-[90vh] flex flex-col items-center justify-center px-4 pt-20 pb-16">
        
        {/* Layered Backgrounds */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          {/* Subtle radial gradients */}
          <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] rounded-full bg-emerald-500/5 blur-[120px]"></div>
          <div className="absolute bottom-[-20%] right-[-10%] w-[800px] h-[800px] rounded-full bg-cyan-500/5 blur-[120px]"></div>
          
          {/* Animated Tech Grid */}
          <div className="absolute inset-0" 
               style={{ 
                 backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
                 backgroundSize: '60px 60px'
               }}>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center max-w-[800px] w-full text-center">
          
          {/* Top Badge */}
          <div className="animate-fadeInUp inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0d1424] border border-[#1e2d45] border-l-[#10b981] border-l-2 shadow-[0_0_15px_rgba(16,185,129,0.1)] mb-8">
            <Sparkles className="w-3.5 h-3.5 text-[#10b981]" />
            <span className="font-mono text-xs text-[#10b981] tracking-wide font-medium">✦ AI-Powered · 5 Specialized Agents · Real-time Analysis</span>
          </div>

          {/* Headline */}
          <h1 className="flex flex-col gap-2 mb-6">
            <span className="animate-fadeInUp stagger-1 text-[42px] md:text-[72px] font-[800] text-white tracking-[-0.03em] leading-none">Train Smarter.</span>
            <span className="animate-fadeInUp stagger-2 text-[42px] md:text-[72px] font-[800] gradient-text-emerald tracking-[-0.03em] leading-none">Rank Faster.</span>
            <span className="animate-fadeInUp stagger-3 text-[42px] md:text-[72px] font-[800] text-white tracking-[-0.03em] leading-none">Code Better.</span>
          </h1>

          {/* Subheadline */}
          <p className="animate-fadeInUp stagger-4 text-[18px] font-normal text-[#94a3b8] max-w-[560px] leading-relaxed mb-10">
            The AI coaching platform that analyzes your Codeforces profile, identifies every weakness, and builds a personalized path to your next rating milestone.
          </p>

          {/* Tab Switcher */}
          <div className="animate-fadeInUp stagger-5 inline-flex p-1 bg-[#0d1424] border border-[#1e2d45] rounded-xl mb-6">
            <button
              onClick={() => setActiveTab('single')}
              className={`flex items-center gap-2 py-2 px-5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'single'
                  ? 'bg-emerald-500/10 text-[#10b981]'
                  : 'text-[#64748b] hover:text-[#94a3b8]'
              }`}
            >
              <Terminal className="w-4 h-4" /> Single
            </button>
            <button
              onClick={() => setActiveTab('compare')}
              className={`flex items-center gap-2 py-2 px-5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'compare'
                  ? 'bg-emerald-500/10 text-[#10b981]'
                  : 'text-[#64748b] hover:text-[#94a3b8]'
              }`}
            >
              <Users className="w-4 h-4" /> Compare
            </button>
          </div>

          {/* Input Row */}
          <div className="animate-fadeInUp stagger-5 w-full max-w-[480px]">
            {activeTab === 'single' ? (
              <form onSubmit={handleSingleSubmit} className="flex bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-1.5 pl-5 focus-within:border-[#10b981] focus-within:shadow-[0_0_20px_rgba(16,185,129,0.15)] transition-all">
                <input
                  type="text"
                  placeholder="Enter Codeforces handle..."
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  disabled={loading}
                  className="flex-grow bg-transparent outline-none text-white placeholder-[#475569] text-[16px] min-w-0"
                  required
                />
                <button
                  type="submit"
                  disabled={loading || !handle.trim()}
                  className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-semibold hover:brightness-110 transition-all hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
                >
                  {loading ? (
                    <svg className="animate-spin w-5 h-5 text-black" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="31.4 31.4" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <>Analyze Profile <ArrowRight className="w-4 h-4" /></>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCompareSubmit} className="flex flex-col gap-3">
                <div className="flex bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-1.5 pl-5 focus-within:border-[#10b981] transition-all">
                  <input
                    type="text"
                    placeholder="First handle..."
                    value={handle1}
                    onChange={(e) => setHandle1(e.target.value)}
                    disabled={loading}
                    className="flex-grow bg-transparent outline-none text-white placeholder-[#475569] text-[16px] min-w-0 py-2"
                    required
                  />
                </div>
                <div className="flex bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-1.5 pl-5 focus-within:border-[#10b981] transition-all">
                  <input
                    type="text"
                    placeholder="Second handle..."
                    value={handle2}
                    onChange={(e) => setHandle2(e.target.value)}
                    disabled={loading}
                    className="flex-grow bg-transparent outline-none text-white placeholder-[#475569] text-[16px] min-w-0 py-2"
                    required
                  />
                  <button
                    type="submit"
                    disabled={loading || !handle1.trim() || !handle2.trim()}
                    className="flex items-center justify-center gap-2 px-6 py-2 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-semibold hover:brightness-110 transition-all hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
                  >
                    {loading ? '...' : 'Compare'}
                  </button>
                </div>
              </form>
            )}
            
            <div className="mt-4 text-[12px] text-[#475569]">
              No account needed · Free · Powered by Gemini AI
            </div>
          </div>

          {/* Social Proof Strip */}
          <div className="animate-fadeInUp stagger-5 mt-[60px] flex flex-col sm:flex-row items-center gap-4 text-[#64748b] text-[13px] font-medium">
            <div className="flex -space-x-2">
              <div className="w-6 h-6 rounded-full border-2 border-[#0a0f1a] bg-[#808080]"></div>
              <div className="w-6 h-6 rounded-full border-2 border-[#0a0f1a] bg-[#008000]"></div>
              <div className="w-6 h-6 rounded-full border-2 border-[#0a0f1a] bg-[#03a89e]"></div>
              <div className="w-6 h-6 rounded-full border-2 border-[#0a0f1a] bg-[#0000ff]"></div>
              <div className="w-6 h-6 rounded-full border-2 border-[#0a0f1a] bg-gradient-to-r from-[#ff0000] to-[#ff8c00]"></div>
            </div>
            <span>Join 10,000+ competitive programmers leveling up</span>
          </div>

        </div>
      </section>

      {/* ─── Feature Cards Row ─── */}
      <section 
        ref={featuresRef}
        className="w-full max-w-[1100px] px-4 py-20 relative z-10"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <div className={`card p-6 flex flex-col border-t-[3px] border-t-[#06b6d4] ${featuresInView ? 'animate-fadeInUp stagger-1' : 'opacity-0'}`}>
            <div className="w-12 h-12 rounded-xl bg-[#0c4a6e] flex items-center justify-center mb-5 animate-cyanPulse">
              <BarChart2 className="w-6 h-6 text-[#22d3ee]" />
            </div>
            <h3 className="text-[16px] font-semibold text-white mb-2">Performance DNA</h3>
            <p className="text-[14px] text-[#94a3b8] leading-relaxed">
              Deep analysis of your tag-wise solve rates, rating trajectory, and contest performance patterns.
            </p>
          </div>

          <div className={`card p-6 flex flex-col border-t-[3px] border-t-[#10b981] ${featuresInView ? 'animate-fadeInUp stagger-2' : 'opacity-0'}`}>
            <div className="w-12 h-12 rounded-xl bg-[#064e3b] flex items-center justify-center mb-5 animate-emeraldPulse">
              <Calendar className="w-6 h-6 text-[#34d399]" />
            </div>
            <h3 className="text-[16px] font-semibold text-white mb-2">AI Practice Plans</h3>
            <p className="text-[14px] text-[#94a3b8] leading-relaxed">
              5 specialized AI agents collaborate to build your personalized weekly training schedule and adapt it in real-time.
            </p>
          </div>

          <div className={`card p-6 flex flex-col border-t-[3px] border-t-[#f59e0b] ${featuresInView ? 'animate-fadeInUp stagger-3' : 'opacity-0'}`}>
            <div className="w-12 h-12 rounded-xl bg-[#451a03] flex items-center justify-center mb-5" style={{ boxShadow: '0 0 20px rgba(245,158,11,0.2)'}}>
              <TrendingUp className="w-6 h-6 text-[#fbbf24]" />
            </div>
            <h3 className="text-[16px] font-semibold text-white mb-2">Rating Prediction</h3>
            <p className="text-[14px] text-[#94a3b8] leading-relaxed">
              ML-powered forecasting tells you exactly how many contests until your next milestone.
            </p>
          </div>

        </div>
      </section>

      {/* ─── How It Works Section ─── */}
      <section 
        ref={timelineRef}
        className="w-full max-w-[1100px] px-4 py-20 pb-32 relative z-10"
      >
        <div className="text-center mb-16">
          <h2 className="text-[22px] font-semibold text-white">How It Works</h2>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-0 relative">
          
          {/* Connecting Line (Desktop) */}
          <div className="hidden md:block absolute top-6 left-[10%] right-[10%] h-[2px] border-t-2 border-dashed border-[#1e2d45] -z-10"></div>

          {[
            { num: 1, title: 'Enter Handle', desc: 'No signup required' },
            { num: 2, title: 'Analyze Profile', desc: 'Deep data extraction' },
            { num: 3, title: 'Get Coached', desc: 'Custom AI practice plan', active: true },
            { num: 4, title: 'Rank Up', desc: 'Hit your next milestone' }
          ].map((step, idx) => (
            <div key={idx} className={`flex flex-col items-center text-center w-full md:w-1/4 ${timelineInView ? `animate-fadeInUp stagger-${idx+1}` : 'opacity-0'}`}>
              <div className={`w-12 h-12 rounded-full flex items-center justify-center font-mono font-bold text-lg mb-4 transition-all
                ${step.active 
                  ? 'bg-[#10b981] text-[#0a0f1a] shadow-[0_0_20px_rgba(16,185,129,0.3)]' 
                  : 'bg-[#0d1424] border-2 border-[#1e2d45] text-[#94a3b8]'
                }`}
              >
                {step.num}
              </div>
              <h3 className={`text-[16px] font-semibold mb-1 ${step.active ? 'text-[#10b981]' : 'text-white'}`}>{step.title}</h3>
              <p className="text-[13px] text-[#64748b]">{step.desc}</p>
            </div>
          ))}
          
        </div>
      </section>

    </div>
  );
}
