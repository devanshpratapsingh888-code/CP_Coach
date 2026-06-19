import React from 'react';

export function getRankColor(rank) {
  if (!rank) return '#808080';
  const r = rank.toLowerCase();
  if (r.includes('legendary') || r.includes('grandmaster')) return '#ff0000';
  if (r.includes('master')) return '#ff8c00';
  if (r.includes('candidate')) return '#aa00aa';
  if (r.includes('expert')) return '#0000ff';
  if (r.includes('specialist')) return '#03a89e';
  if (r.includes('pupil')) return '#008000';
  return '#808080';
}

export default function ProfileCard({ profile, action }) {
  const rankColor = getRankColor(profile.rank);

  return (
    <div 
      className="flex flex-col md:flex-row items-center gap-6 bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-6 relative overflow-hidden transition-all duration-300 hover:border-[#243450] animate-fadeInScale"
      style={{ borderLeftWidth: '4px', borderLeftColor: rankColor }}
    >
      {/* Subtle Gradient Background */}
      <div 
        className="absolute inset-0 z-0 opacity-5 pointer-events-none"
        style={{ background: `linear-gradient(135deg, ${rankColor}, transparent 60%)` }}
      ></div>

      <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start flex-1 gap-6 w-full">
        {/* Left Section: Avatar */}
        <div className="shrink-0 relative">
          {profile.avatar && !profile.avatar.includes('no-avatar') ? (
            <img
              src={profile.avatar}
              alt={profile.handle}
              className="w-20 h-20 rounded-full object-cover border-[3px] bg-[#0a0f1a]"
              style={{ borderColor: rankColor }}
            />
          ) : (
            <div 
              className="w-20 h-20 rounded-full flex items-center justify-center font-bold text-3xl border-[3px] bg-[#0a0f1a]"
              style={{ borderColor: rankColor, color: rankColor }}
            >
              {profile.handle ? profile.handle.charAt(0).toUpperCase() : '?'}
            </div>
          )}
        </div>

        {/* Center Section: Handle & Details */}
        <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left">
          <h1 
            className="text-[24px] font-[700] tracking-tight mb-1"
            style={{ color: rankColor }}
          >
            {profile.handle}
          </h1>
          <div className="font-mono text-[14px] font-semibold mb-3 capitalize" style={{ color: rankColor }}>
            {profile.rank || 'Unrated'}
          </div>
          
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-[13px] text-[#94a3b8]">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#475569]"></span>
              {profile.country || 'Unknown Region'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#475569]"></span>
              {profile.organization && profile.organization !== 'None' ? profile.organization : 'Independent'}
            </span>
          </div>
        </div>

        {/* Right Section: Stat Pills & Action */}
        <div className="flex flex-col items-center md:items-end gap-3 shrink-0 mt-4 md:mt-0">
          <div className="flex flex-wrap justify-center md:justify-end gap-3">
            <div className="flex flex-col items-center px-4 py-2 bg-[#111827] border border-[#1e2d45] rounded-xl min-w-[90px]">
              <span className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-1">Current</span>
              <span className="font-mono text-[14px] font-bold text-white">
                {profile.rating || 0}
              </span>
            </div>
            <div className="flex flex-col items-center px-4 py-2 bg-[#111827] border border-[#1e2d45] rounded-xl min-w-[90px]">
              <span className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-1">Peak</span>
              <span className="font-mono text-[14px] font-bold text-white">
                {profile.maxRating || 0}
              </span>
            </div>
            <div className="flex flex-col items-center px-4 py-2 bg-[#111827] border border-[#1e2d45] rounded-xl min-w-[90px]">
              <span className="text-[11px] font-semibold text-[#64748b] uppercase tracking-wider mb-1">Contrib</span>
              <span className={`font-mono text-[14px] font-bold ${profile.contribution > 0 ? 'text-[#10b981]' : profile.contribution < 0 ? 'text-[#ef4444]' : 'text-white'}`}>
                {profile.contribution > 0 ? `+${profile.contribution}` : profile.contribution}
              </span>
            </div>
          </div>
          {action && <div className="mt-1 w-full flex justify-center md:justify-end">{action}</div>}
        </div>
      </div>
    </div>
  );
}
