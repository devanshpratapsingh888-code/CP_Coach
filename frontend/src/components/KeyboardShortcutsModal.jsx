import React, { useEffect } from 'react';
import { X, Sparkles } from 'lucide-react';

export default function KeyboardShortcutsModal({ isOpen, onClose }) {
  // Listen to escape key locally within the modal for robustness
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shortcutGroups = [
    {
      title: 'Navigation',
      shortcuts: [
        { keys: ['?'], desc: 'Open/close this help modal' },
        { keys: ['Esc'], desc: 'Close open modal or active panels' },
        { keys: ['Alt', 'D'], desc: 'Navigate to Dashboard page' },
        { keys: ['Alt', 'C'], desc: 'Navigate to AI Coach page' },
        { keys: ['Alt', 'S'], desc: 'Open Share modal' },
        { keys: ['/'], desc: 'Focus search bar or CF handle input' }
      ]
    },
    {
      title: 'Dashboard Page',
      shortcuts: [
        { keys: ['1', '–', '6'], desc: 'Jump to dashboard sections (Rating, Stats, Tags, Recs, Review, Predict)' },
        { keys: ['Alt', 'R'], desc: 'Refresh recommendations' },
        { keys: ['Alt', 'P'], desc: 'Generate new practice plan' }
      ]
    },
    {
      title: 'Coach & Timer',
      shortcuts: [
        { keys: ['Alt', 'Enter'], desc: 'Send chat message (from message input)' },
        { keys: ['Alt', 'N'], desc: 'Start new chat conversation' },
        { keys: ['Alt', 'H'], desc: 'Cycle through suggested question prompts' },
        { keys: ['Alt', 'T'], desc: 'Focus active problem timer card' }
      ]
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-[#0a0f1a]/85 backdrop-blur-md transition-opacity cursor-pointer"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-[580px] max-h-[80vh] bg-[#0d1424] border border-[#1e2d45] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] z-10 flex flex-col overflow-hidden animate-fadeInScale">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#1e2d45] shrink-0 bg-[#0d1424]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#10b981]" />
            <div>
              <h3 className="text-[16px] font-bold text-white tracking-wide">Keyboard Shortcuts</h3>
              <p className="text-[12px] text-[#64748b] font-medium mt-0.5">Navigate like a pro</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-850 transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 scrollbar">
          {shortcutGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-3">
              <h4 className="text-[11px] font-extrabold text-[#06b6d4] uppercase tracking-wider pl-0.5">{group.title}</h4>
              <div className="bg-[#0a0f1a] border border-[#1e2d45]/60 rounded-xl divide-y divide-[#1e2d45]/40 overflow-hidden">
                {group.shortcuts.map((shortcut, sIdx) => (
                  <div key={sIdx} className="flex items-center justify-between p-3.5 gap-4">
                    
                    {/* Keys caps */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {shortcut.keys.map((key, kIdx) => {
                        const isDash = key === '–';
                        if (isDash) {
                          return <span key={kIdx} className="text-[#475569] text-xs font-semibold px-0.5">{key}</span>;
                        }
                        return (
                          <React.Fragment key={kIdx}>
                            {kIdx > 0 && shortcut.keys[kIdx - 1] !== '–' && (
                              <span className="text-[#475569] text-[10px] font-bold">+</span>
                            )}
                            <kbd className="bg-[#111827] border border-[#243450] rounded-[5px] font-mono text-[12px] px-2 py-0.5 text-[#94a3b8] shadow-[0_2px_0_#1e2d45] inline-block select-none">
                              {key}
                            </kbd>
                          </React.Fragment>
                        );
                      })}
                    </div>

                    {/* Description */}
                    <span className="text-[13px] text-[#f1f5f9] text-right font-medium leading-tight">
                      {shortcut.desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#1e2d45] bg-[#0a0f1a]/50 text-center shrink-0">
          <p className="text-[11px] italic text-[#64748b] font-medium leading-relaxed">
            Pro tip: Most shortcuts are disabled while typing in inputs.
          </p>
        </div>
      </div>
    </div>
  );
}
