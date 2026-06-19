import React, { useEffect, useState } from 'react';

export default function ShortcutHint({ shortcut, description }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    // Set visible false shortly before removing it from DOM to allow CSS fadeout
    const fadeTimeout = setTimeout(() => {
      setVisible(false);
    }, 1200);

    return () => clearTimeout(fadeTimeout);
  }, [shortcut, description]);

  return (
    <div 
      className={`fixed bottom-[80px] left-1/2 -translate-x-1/2 z-50 bg-[#0a0f1a]/95 backdrop-blur-md border border-[#1e2d45] rounded-lg px-3.5 py-2 shadow-2xl flex items-center gap-2.5 transition-all duration-300 font-mono text-[12px] text-[#94a3b8] pointer-events-none select-none ${
        visible ? 'animate-fadeInUp opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'
      }`}
      style={{
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.6), 0 0 15px rgba(16, 185, 129, 0.05)'
      }}
    >
      <span className="text-[#10b981] font-extrabold tracking-wide uppercase">{shortcut}</span>
      <span className="text-[#475569] font-bold">&rarr;</span>
      <span className="text-[#f1f5f9] font-medium">{description}</span>
    </div>
  );
}
