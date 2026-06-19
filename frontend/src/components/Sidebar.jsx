import React, { useState, useEffect } from 'react';
import { BarChart2, BrainCircuit, ChevronLeft, ChevronRight, Hexagon, Keyboard } from 'lucide-react';
import { useShortcuts } from '../context/ShortcutsContext.jsx';

export default function Sidebar({ activePage, setActivePage, handle, userInfo }) {
  const [expanded, setExpanded] = useState(true);
  const { openModal, isModalOpen } = useShortcuts();
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const shown = localStorage.getItem('shortcuts_hint_shown');
    if (!shown) {
      setShowTooltip(true);
      const timer = setTimeout(() => {
        setShowTooltip(false);
        localStorage.setItem('shortcuts_hint_shown', 'true');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (isModalOpen && showTooltip) {
      setShowTooltip(false);
      localStorage.setItem('shortcuts_hint_shown', 'true');
    }
  }, [isModalOpen, showTooltip]);

  // Helper to get rank color
  const getRankColor = (rank) => {
    if (!rank) return '#808080';
    const r = rank.toLowerCase();
    if (r.includes('legendary') || r.includes('grandmaster')) return '#ff0000';
    if (r.includes('master')) return '#ff8c00';
    if (r.includes('candidate')) return '#aa00aa';
    if (r.includes('expert')) return '#0000ff';
    if (r.includes('specialist')) return '#03a89e';
    if (r.includes('pupil')) return '#008000';
    return '#808080';
  };

  const rankColor = getRankColor(userInfo?.rank);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside 
        className={`hidden md:flex flex-col fixed left-0 top-0 h-screen bg-[#0d1424] border-r border-[#1e2d45] z-40 transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${expanded ? 'w-[240px]' : 'w-[64px]'}`}
      >
        {/* Top Section */}
        <div className="flex flex-col">
          <div className={`flex items-center h-[72px] px-4 ${expanded ? 'justify-start gap-3' : 'justify-center'}`}>
            <div className="relative flex items-center justify-center shrink-0 w-8 h-8 rounded-lg bg-emerald-500/10">
              <Hexagon className="w-5 h-5 text-[#10b981]" fill="rgba(16,185,129,0.2)" />
            </div>
            {expanded && (
              <span className="font-bold text-[18px] text-white tracking-tight">CP Coach</span>
            )}
          </div>
          <div className="w-full h-[1px] bg-[#1e2d45]"></div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 flex flex-col gap-1">
          <button
            onClick={() => setActivePage('dashboard')}
            className={`flex items-center mx-2 px-4 py-[10px] rounded-lg transition-fast group ${
              activePage === 'dashboard' 
                ? 'bg-[rgba(16,185,129,0.08)] text-[#10b981] border-l-2 border-[#10b981]' 
                : 'text-[#64748b] hover:bg-[#111827] hover:text-[#94a3b8] border-l-2 border-transparent'
            } ${expanded ? 'justify-start gap-3' : 'justify-center !px-0'}`}
            title="Dashboard"
          >
            <BarChart2 className={`w-5 h-5 ${activePage === 'dashboard' ? 'text-[#10b981]' : 'text-[#475569] group-hover:text-[#64748b]'}`} />
            {expanded && <span className="text-[14px] font-medium">Dashboard</span>}
          </button>

          <button
            onClick={() => setActivePage('coach')}
            className={`flex items-center mx-2 px-4 py-[10px] rounded-lg transition-fast group ${
              activePage === 'coach' 
                ? 'bg-[rgba(16,185,129,0.08)] text-[#10b981] border-l-2 border-[#10b981]' 
                : 'text-[#64748b] hover:bg-[#111827] hover:text-[#94a3b8] border-l-2 border-transparent'
            } ${expanded ? 'justify-start gap-3' : 'justify-center !px-0'}`}
            title="AI Coach"
          >
            <BrainCircuit className={`w-5 h-5 ${activePage === 'coach' ? 'text-[#10b981]' : 'text-[#475569] group-hover:text-[#64748b]'}`} />
            {expanded && <span className="text-[14px] font-medium">AI Coach</span>}
          </button>

          <div className="relative">
            <button
              onClick={openModal}
              className={`flex items-center mx-2 px-4 py-[10px] rounded-lg transition-fast group text-[#64748b] hover:bg-[#111827] hover:text-[#94a3b8] border-l-2 border-transparent ${expanded ? 'justify-start gap-3' : 'justify-center !px-0'} w-[calc(100%-16px)] cursor-pointer`}
              title="Keyboard Shortcuts (?)"
            >
              <Keyboard className="w-5 h-5 text-[#475569] group-hover:text-[#64748b]" />
              {expanded && <span className="text-[14px] font-medium">Shortcuts</span>}
            </button>
            {showTooltip && (
              <div 
                className={`absolute ${expanded ? 'left-[225px]' : 'left-[65px]'} top-1/2 -translate-y-1/2 bg-[#0d1424] border border-[#10b981]/50 rounded-lg p-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.7)] z-50 text-[11px] font-semibold text-[#10b981] animate-fadeInScale whitespace-nowrap`}
                style={{
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 10px rgba(16, 185, 129, 0.1)'
                }}
              >
                Press <kbd className="bg-[#111827] border border-[#243450] rounded px-1.5 py-0.5 text-slate-350 font-mono text-[10px]">?</kbd> for keyboard shortcuts
              </div>
            )}
          </div>
        </nav>

        {/* Bottom Section */}
        <div className="flex flex-col mt-auto border-t border-[#1e2d45]">
          
          {/* Collapse Toggle */}
          <button 
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-center p-3 text-[#475569] hover:text-[#10b981] hover:bg-[#111827] transition-colors w-full"
          >
            {expanded ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>

          {/* User Card */}
          {handle && (
            <div className={`p-4 flex items-center ${expanded ? 'gap-3' : 'justify-center'}`}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-[#064e3b] text-[#10b981] font-bold text-lg border border-[#1e2d45]">
                {handle.charAt(0).toUpperCase()}
              </div>
              {expanded && (
                <div className="flex flex-col min-w-0">
                  <span className="text-[14px] font-semibold text-white truncate">{handle}</span>
                  <span className="font-mono text-[12px]" style={{ color: rankColor }}>
                    {userInfo?.rank || 'Unrated'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-[64px] bg-[#0d1424] border-t border-[#1e2d45] z-50 flex items-center justify-around px-2">
        <button
          onClick={() => setActivePage('dashboard')}
          className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${
            activePage === 'dashboard' ? 'text-[#10b981]' : 'text-[#64748b]'
          }`}
        >
          <BarChart2 className="w-5 h-5" />
          <span className="text-[11px] font-medium">Dashboard</span>
        </button>

        <button
          onClick={() => setActivePage('coach')}
          className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${
            activePage === 'coach' ? 'text-[#10b981]' : 'text-[#64748b]'
          }`}
        >
          <BrainCircuit className="w-5 h-5" />
          <span className="text-[11px] font-medium">AI Coach</span>
        </button>
      </div>
    </>
  );
}
