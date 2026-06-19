export const colors = {
  // Backgrounds
  bg: {
    primary:   '#0a0f1a',   // near-black midnight
    secondary: '#0d1424',   // card backgrounds
    tertiary:  '#111827',   // elevated surfaces
    hover:     '#131d30',   // hover state bg
  },
  // Borders
  border: {
    subtle:  '#1e2d45',     // default card borders
    medium:  '#243450',     // hover borders
    strong:  '#2d4168',     // active/focus borders
    glow:    '#10b981',     // emerald glow border
  },
  // Accent palette
  emerald: {
    dim:     '#064e3b',
    muted:   '#065f46',
    base:    '#10b981',
    bright:  '#34d399',
    glow:    'rgba(16,185,129,0.15)',
    glowMd:  'rgba(16,185,129,0.25)',
  },
  cyan: {
    dim:     '#0c4a6e',
    muted:   '#0e5a82',
    base:    '#06b6d4',
    bright:  '#22d3ee',
    glow:    'rgba(6,182,212,0.15)',
  },
  crimson: {
    dim:     '#450a0a',
    base:    '#ef4444',
    bright:  '#f87171',
    glow:    'rgba(239,68,68,0.15)',
  },
  amber: {
    base:    '#f59e0b',
    bright:  '#fbbf24',
    glow:    'rgba(245,158,11,0.15)',
  },
  // Text
  text: {
    primary:   '#f1f5f9',
    secondary: '#94a3b8',
    muted:     '#475569',
    inverse:   '#0a0f1a',
  },
  // Codeforces rank colors (keep exact)
  ranks: {
    newbie:         '#808080',
    pupil:          '#008000',
    specialist:     '#03a89e',
    expert:         '#0000ff',
    candidateMaster:'#aa00aa',
    master:         '#ff8c00',
    grandmaster:    '#ff0000',
    legendary:      '#ff0000',
  }
};

export const shadows = {
  cardDefault: '0 1px 3px rgba(0,0,0,0.4), 0 0 0 1px #1e2d45',
  cardHover:   '0 4px 20px rgba(0,0,0,0.5), 0 0 0 1px #243450',
  emeraldGlow: '0 0 20px rgba(16,185,129,0.2), 0 0 40px rgba(16,185,129,0.08)',
  cyanGlow:    '0 0 20px rgba(6,182,212,0.2), 0 0 40px rgba(6,182,212,0.08)',
  crimsonGlow: '0 0 20px rgba(239,68,68,0.2)',
};

export const transitions = {
  fast:   'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
  base:   'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  slow:   'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  spring: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
};

export const fonts = {
  display: "\'Inter\', \'SF Pro Display\', system-ui, sans-serif",
  mono:    "\'JetBrains Mono\', \'Fira Code\', \'Cascadia Code\', monospace",
};
