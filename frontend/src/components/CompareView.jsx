import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Trophy, Award, Star, Zap, Check, ChevronLeft } from 'lucide-react';
const getRankClass = (rank) => {
  if (!rank) return 'text-[#64748b]';
  const r = rank.toLowerCase();
  if (r.includes('legendary') || r.includes('grandmaster')) return 'text-[#ef4444]';
  if (r.includes('master')) return 'text-[#f59e0b]';
  if (r.includes('candidate')) return 'text-[#8b5cf6]';
  if (r.includes('expert')) return 'text-[#3b82f6]';
  if (r.includes('specialist')) return 'text-[#06b6d4]';
  if (r.includes('pupil')) return 'text-[#10b981]';
  return 'text-[#64748b]';
};

export default function CompareView({ data, onBack }) {
  const { user1, user2 } = data;

  // Process rating history overlay data
  const compareChartData = useMemo(() => {
    const u1Contests = user1.contests || [];
    const u2Contests = user2.contests || [];
    const maxLen = Math.max(u1Contests.length, u2Contests.length);
    const chartData = [];

    for (let i = 0; i < maxLen; i++) {
      const u1Point = u1Contests[i];
      const u2Point = u2Contests[i];
      chartData.push({
        contestIndex: i + 1,
        [user1.profile.handle]: u1Point ? u1Point.newRating : null,
        [user2.profile.handle]: u2Point ? u2Point.newRating : null,
        u1Name: u1Point ? u1Point.contestName : null,
        u2Name: u2Point ? u2Point.contestName : null,
      });
    }
    return chartData;
  }, [user1, user2]);

  // Helper to determine who wins a stat comparison
  const getWinnerClass = (val1, val2, currentIsVal1) => {
    if (val1 === val2) return 'border-slate-800';
    if (currentIsVal1) {
      return val1 > val2 
        ? 'border-emerald-500/30 bg-emerald-500/5 ring-1 ring-emerald-500/20' 
        : 'border-slate-800 opacity-60';
    } else {
      return val2 > val1 
        ? 'border-emerald-500/30 bg-emerald-500/5 ring-1 ring-emerald-500/20' 
        : 'border-slate-800 opacity-60';
    }
  };

  const CustomCompareTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0].payload;
      return (
        <div className="bg-slate-950/95 border border-slate-800 p-4 rounded-xl shadow-2xl backdrop-blur-md text-xs">
          <p className="text-slate-400 font-bold mb-2">Contest #{dataPoint.contestIndex}</p>
          <div className="flex flex-col gap-2">
            {payload.map((p, idx) => {
              const handleName = p.name;
              const isU1 = handleName === user1.profile.handle;
              const contestName = isU1 ? dataPoint.u1Name : dataPoint.u2Name;
              return (
                <div key={idx} className="border-t border-slate-800/80 pt-1.5 first:border-0 first:pt-0">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.stroke }}></span>
                    <span className="text-slate-200">{handleName}: {p.value}</span>
                  </div>
                  {contestName && (
                    <p className="text-slate-450 italic font-medium truncate max-w-xs">{contestName}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      
      {/* Back button */}
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-slate-200 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to single search</span>
      </button>

      {/* Side-by-Side Profiles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* User 1 Card */}
        <div className="bg-slate-900/60 light-theme:bg-white border border-slate-800 light-theme:border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <img 
            src={user1.profile.avatar || 'https://via.placeholder.com/150'} 
            alt={user1.profile.handle}
            className="w-16 h-16 rounded-full object-cover border border-slate-700 bg-slate-950" 
          />
          <div>
            <h4 className={`text-xl font-black ${getRankClass(user1.profile.rank)}`}>
              {user1.profile.handle}
            </h4>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 light-theme:bg-slate-100 uppercase tracking-wider text-slate-300 light-theme:text-slate-600 block w-fit mt-1">
              {user1.profile.rank}
            </span>
          </div>
        </div>

        {/* User 2 Card */}
        <div className="bg-slate-900/60 light-theme:bg-white border border-slate-800 light-theme:border-slate-200 rounded-2xl p-5 flex items-center gap-4">
          <img 
            src={user2.profile.avatar || 'https://via.placeholder.com/150'} 
            alt={user2.profile.handle}
            className="w-16 h-16 rounded-full object-cover border border-slate-700 bg-slate-950" 
          />
          <div>
            <h4 className={`text-xl font-black ${getRankClass(user2.profile.rank)}`}>
              {user2.profile.handle}
            </h4>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 light-theme:bg-slate-100 uppercase tracking-wider text-slate-300 light-theme:text-slate-600 block w-fit mt-1">
              {user2.profile.rank}
            </span>
          </div>
        </div>

      </div>

      {/* Head-to-Head Comparison Stats */}
      <div className="bg-slate-900/60 light-theme:bg-white light-theme:shadow-md border border-slate-800 light-theme:border-slate-200 rounded-2xl p-6 backdrop-blur-xl">
        <h3 className="text-lg font-bold mb-6 text-slate-100 light-theme:text-slate-800 text-center flex items-center justify-center gap-2">
          <Zap className="w-5 h-5 text-amber-500 animate-pulse" />
          <span>Head-to-Head Stats</span>
        </h3>

        <div className="grid grid-cols-3 gap-y-4 gap-x-2 text-center items-center">
          
          {/* Header Row */}
          <div className="text-left font-bold text-slate-400 text-xs uppercase tracking-wider">Metric</div>
          <div className={`font-black text-sm ${getRankClass(user1.profile.rank)}`}>{user1.profile.handle}</div>
          <div className={`font-black text-sm ${getRankClass(user2.profile.rank)}`}>{user2.profile.handle}</div>

          {/* Current Rating */}
          <div className="text-left text-xs sm:text-sm font-semibold text-slate-400 py-2">Current Rating</div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.profile.rating, user2.profile.rating, true)}`}>
            <span className={`text-base font-black ${getRankClass(user1.profile.rank)}`}>{user1.profile.rating || 0}</span>
            {user1.profile.rating > user2.profile.rating && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.profile.rating, user2.profile.rating, false)}`}>
            <span className={`text-base font-black ${getRankClass(user2.profile.rank)}`}>{user2.profile.rating || 0}</span>
            {user2.profile.rating > user1.profile.rating && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>

          {/* Max Rating */}
          <div className="text-left text-xs sm:text-sm font-semibold text-slate-400 py-2">Max Rating</div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.profile.maxRating, user2.profile.maxRating, true)}`}>
            <span className="text-base font-black text-slate-200 light-theme:text-slate-800">{user1.profile.maxRating || 0}</span>
            {user1.profile.maxRating > user2.profile.maxRating && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.profile.maxRating, user2.profile.maxRating, false)}`}>
            <span className="text-base font-black text-slate-200 light-theme:text-slate-800">{user2.profile.maxRating || 0}</span>
            {user2.profile.maxRating > user1.profile.maxRating && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>

          {/* Solved Problems */}
          <div className="text-left text-xs sm:text-sm font-semibold text-slate-400 py-2">Solved Problems</div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.stats.totalSolved, user2.stats.totalSolved, true)}`}>
            <span className="text-base font-black text-slate-200 light-theme:text-slate-800">{user1.stats.totalSolved}</span>
            {user1.stats.totalSolved > user2.stats.totalSolved && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.stats.totalSolved, user2.stats.totalSolved, false)}`}>
            <span className="text-base font-black text-slate-200 light-theme:text-slate-800">{user2.stats.totalSolved}</span>
            {user2.stats.totalSolved > user1.stats.totalSolved && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>

          {/* Contests played */}
          <div className="text-left text-xs sm:text-sm font-semibold text-slate-400 py-2">Contests Played</div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.contests.length, user2.contests.length, true)}`}>
            <span className="text-base font-black text-slate-200 light-theme:text-slate-800">{user1.contests.length}</span>
            {user1.contests.length > user2.contests.length && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.contests.length, user2.contests.length, false)}`}>
            <span className="text-base font-black text-slate-200 light-theme:text-slate-800">{user2.contests.length}</span>
            {user2.contests.length > user1.contests.length && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>

          {/* Contribution */}
          <div className="text-left text-xs sm:text-sm font-semibold text-slate-400 py-2">Contribution</div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.profile.contribution, user2.profile.contribution, true)}`}>
            <span className={`text-base font-black ${user1.profile.contribution >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {user1.profile.contribution}
            </span>
            {user1.profile.contribution > user2.profile.contribution && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>
          <div className={`p-3 rounded-xl border ${getWinnerClass(user1.profile.contribution, user2.profile.contribution, false)}`}>
            <span className={`text-base font-black ${user2.profile.contribution >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {user2.profile.contribution}
            </span>
            {user2.profile.contribution > user1.profile.contribution && <Check className="w-4 h-4 text-emerald-400 mx-auto mt-1" />}
          </div>

        </div>
      </div>

      {/* Trajectory comparison line chart */}
      <div className="bg-slate-900/60 light-theme:bg-white light-theme:shadow-md border border-slate-800 light-theme:border-slate-200 rounded-2xl p-6 backdrop-blur-xl">
        <h3 className="text-lg font-bold mb-4 text-slate-100 light-theme:text-slate-800 flex items-center gap-2">
          📈 Rating History Trajectory Overlay
        </h3>
        <p className="text-xs text-slate-450 light-theme:text-slate-500 mb-6">Compare contest career rating milestones side by side</p>

        <div className="w-full h-96">
          {compareChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={compareChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(51, 65, 85, 0.2)" />
                <XAxis 
                  dataKey="contestIndex" 
                  stroke="#64748b" 
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: 'Contest Career Count', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 10 }}
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomCompareTooltip />} />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Line
                  name={user1.profile.handle}
                  type="monotone"
                  dataKey={user1.profile.handle}
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                  animationDuration={800}
                />
                <Line
                  name={user2.profile.handle}
                  type="monotone"
                  dataKey={user2.profile.handle}
                  stroke="#ec4899"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                  animationDuration={800}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full text-center text-slate-400 py-24">No contest trajectories to compare</div>
          )}
        </div>
      </div>

    </div>
  );
}
