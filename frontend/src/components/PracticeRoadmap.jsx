import React, { useState, useEffect } from 'react';
import { Compass, BookOpen, ExternalLink, CheckCircle, ArrowRight, AlertTriangle } from 'lucide-react';

export default function PracticeRoadmap({ roadmap: initialRoadmap, handle }) {
  const [roadmap, setRoadmap] = useState(initialRoadmap || []);
  
  // Helper to parse ratings from targetDifficulty string (e.g. "1200–1400")
  const getInitialRatings = () => {
    if (initialRoadmap && initialRoadmap.length > 0 && initialRoadmap[0].targetDifficulty) {
      const parts = initialRoadmap[0].targetDifficulty.split('–');
      const min = parseInt(parts[0], 10);
      const max = parseInt(parts[1], 10);
      return { min: isNaN(min) ? 1200 : min, max: isNaN(max) ? 1400 : max };
    }
    return { min: 1200, max: 1400 };
  };

  const initialRatings = getInitialRatings();
  const [minRating, setMinRating] = useState(initialRatings.min);
  const [maxRating, setMaxRating] = useState(initialRatings.max);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(null);

  // Sync local states if handle or props change
  useEffect(() => {
    setRoadmap(initialRoadmap || []);
    const ratings = getInitialRatings();
    setMinRating(ratings.min);
    setMaxRating(ratings.max);
    setError(null);
  }, [initialRoadmap, handle]);

  // Generate standard Codeforces ratings dropdown choices (800 to 3500)
  const ratingOptions = [];
  for (let r = 800; r <= 3500; r += 100) {
    ratingOptions.push(r);
  }

  const handleUpdateRoadmap = async () => {
    if (minRating > maxRating) {
      setError("Min Rating cannot be greater than Max Rating.");
      return;
    }
    setUpdating(true);
    setError(null);
    try {
      const response = await fetch(`http://localhost:5000/api/user/${encodeURIComponent(handle)}/roadmap?minRating=${minRating}&maxRating=${maxRating}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update practice roadmap');
      }
      setRoadmap(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  // Helper to color-code rating badges
  const getRatingBadgeClass = (rating) => {
    if (!rating) return 'bg-slate-800 text-slate-400 border border-slate-700';
    if (rating < 1200) return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
    if (rating < 1600) return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
    if (rating < 1900) return 'bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20';
    if (rating < 2400) return 'bg-orange-500/10 text-orange-400 border border-orange-500/20';
    return 'bg-red-500/10 text-red-500 border border-red-500/20';
  };

  return (
    <div className="glass-panel">
      
      {/* Header Panel */}
      <div className="flex items-center gap-2.5 mb-6">
        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <Compass className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-100 light-theme:text-slate-800 flex items-center gap-2">
            🗺️ Personalized Practice Roadmap
          </h3>
          <p className="text-xs text-slate-450 light-theme:text-slate-500">Targeted practice recommendations to overcome weaknesses</p>
        </div>
      </div>

      {/* Target Difficulty Selector Panel */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-4 p-4 mb-6 sleek-card">
        <div className="flex-1 space-y-1.5">
          <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Min Rating</label>
          <select
            value={minRating}
            onChange={(e) => setMinRating(parseInt(e.target.value, 10))}
            className="w-full bg-slate-900 light-theme:bg-white border border-slate-800 light-theme:border-slate-350 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 light-theme:text-slate-800 focus:border-emerald-500 focus:outline-none transition cursor-pointer"
          >
            {ratingOptions.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="flex-1 space-y-1.5">
          <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Max Rating</label>
          <select
            value={maxRating}
            onChange={(e) => setMaxRating(parseInt(e.target.value, 10))}
            className="w-full bg-slate-900 light-theme:bg-white border border-slate-800 light-theme:border-slate-350 rounded-xl px-3 py-2 text-xs font-bold text-slate-200 light-theme:text-slate-800 focus:border-emerald-500 focus:outline-none transition cursor-pointer"
          >
            {ratingOptions.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <button
          onClick={handleUpdateRoadmap}
          disabled={updating}
          className="btn-minimal-primary text-xs !py-2.5 !px-5 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {updating ? 'Generating...' : 'Generate Questions'}
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 mb-4 rounded-xl bg-red-500/5 border border-red-500/10 text-[11px] text-rose-400 flex items-center gap-2 animate-fade-in-up">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Roadmap Content */}
      {updating ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <div className="relative w-10 h-10">
            <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20"></div>
            <div className="absolute inset-0 rounded-full border-4 border-t-emerald-500 animate-spin"></div>
          </div>
          <p className="text-xs text-slate-400 font-semibold animate-pulse">Analyzing global problemset for custom ratings...</p>
        </div>
      ) : roadmap.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-slate-400 light-theme:text-slate-500">No practice roadmap recommendations available for this range.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {roadmap.map((item, index) => (
            <div 
              key={index} 
              className="border border-slate-800 light-theme:border-slate-200 rounded-xl p-5 bg-slate-950/20 light-theme:bg-slate-50/50 hover:bg-slate-950/40 light-theme:hover:bg-slate-50 transition duration-300 animate-fade-in-up"
            >
              {/* Header / Target */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-850 light-theme:border-slate-200/60 pb-4 mb-4">
                <div>
                  <span className="text-xs text-emerald-400 font-extrabold uppercase tracking-widest block mb-1">
                    Focus Area #{index + 1}
                  </span>
                  <h4 className="text-lg font-extrabold capitalize text-slate-100 light-theme:text-slate-800 flex items-center gap-2">
                    {item.tag}
                    <span className="text-xs font-normal text-slate-400 normal-case">
                      (Solve Rate: {item.solveRate}%)
                    </span>
                  </h4>
                </div>
                <div className="text-left sm:text-right bg-slate-900 light-theme:bg-slate-100 border border-slate-800 light-theme:border-slate-200 px-3.5 py-1.5 rounded-xl">
                  <span className="block text-[10px] text-slate-450 uppercase font-bold tracking-wider">Target Difficulty</span>
                  <span className="text-sm font-black text-emerald-400">{item.targetDifficulty}</span>
                </div>
              </div>

              {/* Recommendation detail */}
              <p className="text-sm text-slate-300 light-theme:text-slate-700 font-medium flex items-center gap-2 mb-4">
                <ArrowRight className="w-4 h-4 text-emerald-400" />
                {item.recommendation}
              </p>

              {/* Recommended Problems */}
              <div>
                <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Recommended Problems ({item.problems.length})</span>
                </h5>
                
                {item.problems.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {item.problems.map(p => (
                      <a
                        key={p.id}
                        href={p.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between p-3 rounded-lg border border-slate-850 light-theme:border-slate-200 bg-slate-900/30 light-theme:bg-white hover:bg-slate-850/60 light-theme:hover:bg-emerald-50/20 hover:border-slate-750 light-theme:hover:border-emerald-200 transition-all"
                      >
                        <div className="flex-1 min-w-0 pr-2">
                          <span className="text-xs text-slate-455 block truncate">
                            Codeforces {p.id}
                          </span>
                          <span className="text-sm font-bold text-slate-200 light-theme:text-slate-800 group-hover:text-emerald-400 transition-colors truncate block">
                            {p.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className={`text-xs px-2.5 py-0.5 rounded-md font-bold ${getRatingBadgeClass(p.rating)}`}>
                            {p.rating}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-emerald-455 bg-emerald-950/20 border border-emerald-500/10 p-3 rounded-lg w-full">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    <span>No matching unsolved problems found in this rating range. Try expanding your rating span or select different bounds!</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
