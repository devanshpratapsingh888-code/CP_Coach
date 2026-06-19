import React, { useState, useEffect } from 'react';
import { Sun, Moon, Sparkles, User, AlertTriangle } from 'lucide-react';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import CompareView from './components/CompareView';
import Sidebar from './components/Sidebar';
import CoachPage from './pages/CoachPage';
import SharePage from './pages/SharePage';
import { NotificationProvider } from './context/NotificationContext';
import NotificationToast from './components/NotificationToast';
import { TimerProvider } from './context/TimerContext';
import ProblemTimer from './components/ProblemTimer';
import { ShortcutsProvider, useShortcuts } from './context/ShortcutsContext.jsx';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts.js';
import ShareModal from './components/ShareModal';
import useOnboarding from './hooks/useOnboarding.js';
import OnboardingFlow from './components/OnboardingFlow.jsx';

const getInitialPageState = () => {
  const path = window.location.pathname;
  if (path.startsWith('/share/')) {
    const parts = path.split('/');
    const handleVal = parts[parts.length - 1] || parts[parts.length - 2];
    if (handleVal && handleVal !== 'share') {
      return { pageName: 'share', handleName: handleVal };
    }
  }
  return { pageName: 'landing', handleName: null };
};

const initialRoute = getInitialPageState();

function AppContent() {
  const [theme, setTheme] = useState('dark');
  const [page, setPage] = useState(initialRoute.pageName);
  const [shareHandle, setShareHandle] = useState(initialRoute.handleName);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [comparisonData, setComparisonData] = useState(null);
  const [currentHandle, setCurrentHandle] = useState(null);

  // Onboarding Gating
  const {
    shouldShow: shouldShowOnboarding,
    track: onboardingTrack,
    onboardingData,
    completeOnboarding
  } = useOnboarding(dashboardData ? currentHandle : null, (track, target) => {
    if (target === 'coach') {
      setPage('coach');
    } else if (target && target !== 'dashboard') {
      setPage('dashboard');
      const targetMap = {
        recommendations: 4,
        review: 5,
        prediction: 6
      };
      const secNum = targetMap[target];
      if (secNum) {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('shortcuts-jump-to-section', { detail: { sectionNum: secNum } }));
        }, 100);
      }
    } else {
      setPage('dashboard');
    }
  });

  const { openModal, closeModal, isModalOpen, triggerHint } = useShortcuts();
  const [isShareOpen, setIsShareOpen] = useState(false);

  useKeyboardShortcuts({
    '?': (e) => {
      e.preventDefault();
      if (isModalOpen) {
        closeModal();
      } else {
        openModal();
      }
    },
    'escape': (e) => {
      e.preventDefault();
      closeModal();
      setIsShareOpen(false);
      window.dispatchEvent(new CustomEvent('shortcuts-escape'));
    },
    'alt+d': (e) => {
      e.preventDefault();
      if (currentHandle) {
        setPage('dashboard');
        triggerHint('Alt + D', 'Navigating to Dashboard...');
      }
    },
    'alt+c': (e) => {
      e.preventDefault();
      if (currentHandle) {
        setPage('coach');
        triggerHint('Alt + C', 'Navigating to AI Coach...');
      }
    },
    'alt+s': (e) => {
      e.preventDefault();
      if (currentHandle) {
        setIsShareOpen(prev => {
          const next = !prev;
          triggerHint('Alt + S', next ? 'Opening Share modal...' : 'Closing Share modal...');
          return next;
        });
      }
    },
    'alt+r': (e) => {
      e.preventDefault();
      if (page === 'dashboard' && currentHandle) {
        triggerHint('Alt + R', 'Refreshing recommendations...');
        window.dispatchEvent(new CustomEvent('shortcuts-refresh-recs'));
      }
    },
    'alt+p': (e) => {
      e.preventDefault();
      if (page === 'coach' && currentHandle) {
        triggerHint('Alt + P', 'Generating practice plan...');
        window.dispatchEvent(new CustomEvent('shortcuts-generate-plan'));
      }
    },
    'alt+t': (e) => {
      e.preventDefault();
      if (currentHandle) {
        triggerHint('Alt + T', 'Focusing active timer...');
        window.dispatchEvent(new CustomEvent('shortcuts-focus-timer'));
      }
    },
    '/': (e) => {
      e.preventDefault();
      const input = document.querySelector('input[placeholder*="Search"]') ||
                    document.querySelector('input[placeholder*="Enter Codeforces"]') ||
                    document.querySelector('input[placeholder*="First handle"]') ||
                    document.querySelector('input[type="text"]');
      if (input) {
        input.focus();
        input.select();
        triggerHint('/', 'Focused search/handle input');
      }
    },
    '1': (e) => {
      e.preventDefault();
      if (page === 'dashboard') {
        window.dispatchEvent(new CustomEvent('shortcuts-jump-to-section', { detail: { sectionNum: 1 } }));
        triggerHint('1', 'Jumping to Rating Chart...');
      }
    },
    '2': (e) => {
      e.preventDefault();
      if (page === 'dashboard') {
        window.dispatchEvent(new CustomEvent('shortcuts-jump-to-section', { detail: { sectionNum: 2 } }));
        triggerHint('2', 'Jumping to Problem Stats...');
      }
    },
    '3': (e) => {
      e.preventDefault();
      if (page === 'dashboard') {
        window.dispatchEvent(new CustomEvent('shortcuts-jump-to-section', { detail: { sectionNum: 3 } }));
        triggerHint('3', 'Jumping to Strengths & Weaknesses...');
      }
    },
    '4': (e) => {
      e.preventDefault();
      if (page === 'dashboard') {
        window.dispatchEvent(new CustomEvent('shortcuts-jump-to-section', { detail: { sectionNum: 4 } }));
        triggerHint('4', 'Jumping to Recommendations...');
      }
    },
    '5': (e) => {
      e.preventDefault();
      if (page === 'dashboard') {
        window.dispatchEvent(new CustomEvent('shortcuts-jump-to-section', { detail: { sectionNum: 5 } }));
        triggerHint('5', 'Jumping to AI Code Review...');
      }
    },
    '6': (e) => {
      e.preventDefault();
      if (page === 'dashboard') {
        window.dispatchEvent(new CustomEvent('shortcuts-jump-to-section', { detail: { sectionNum: 6 } }));
        triggerHint('6', 'Jumping to Performance Prediction...');
      }
    }
  });

  // Initialize theme from localStorage or default to dark
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const routeInfo = getInitialPageState();
      setPage(routeInfo.pageName);
      setShareHandle(routeInfo.handleName);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    if (nextTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  };

  const handleAnalyze = async (handle) => {
    setCurrentHandle(handle);
    setPage('dashboard');
    setLoading(true);
    setError(null);
    setDashboardData(null);

    try {
      const response = await fetch(`http://localhost:5000/api/user/${encodeURIComponent(handle)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch dashboard data');
      }

      setDashboardData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompare = async (h1, h2) => {
    setPage('compare');
    setLoading(true);
    setError(null);
    setComparisonData(null);

    try {
      const response = await fetch(`http://localhost:5000/api/compare?handle1=${encodeURIComponent(h1)}&handle2=${encodeURIComponent(h2)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch comparison data');
      }

      setComparisonData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToHome = () => {
    setPage('landing');
    setCurrentHandle(null);
    setDashboardData(null);
    setComparisonData(null);
    setError(null);
  };

  if (page === 'share') {
    return (
      <NotificationProvider>
        <NotificationToast />
        <SharePage handle={shareHandle} />
      </NotificationProvider>
    );
  }

  const showSidebar = page === 'dashboard' || page === 'coach';

  return (
    <div className="min-h-screen flex transition-colors duration-200">
    
    {showSidebar && (
      <Sidebar 
        activePage={page} 
        setActivePage={setPage} 
        handle={currentHandle} 
        userInfo={dashboardData?.profile}
      />
    )}
        
        <div className={`flex flex-col flex-1 w-full transition-all duration-300 ${showSidebar ? 'ml-16 md:ml-56' : ''}`}>
          <NotificationToast />
          
          {/* Floating Header (Only show if not in Coach view, since Coach has its own header) */}
          {page !== 'coach' && (
            <header className="sticky top-0 z-50 px-4 py-3 transition-all">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Logo */}
          <div 
            onClick={handleBackToHome}
            className="flex items-center gap-2 cursor-pointer group select-none flex-shrink-0"
          >
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:scale-110 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="font-black tracking-wider text-slate-100 light-theme:text-slate-900 text-lg group-hover:text-emerald-400 transition-colors">
              CP Coach
            </span>
          </div>

          {/* Capsule Navigation */}
          <nav className="capsule-nav hidden sm:inline-flex">
            <button 
              onClick={handleBackToHome} 
              className={`capsule-nav-link ${page === 'landing' ? 'active' : ''}`}
            >
              Home
            </button>
            <button 
              onClick={() => page !== 'landing' && setPage(page)} 
              className={`capsule-nav-link ${page === 'dashboard' ? 'active' : ''}`}
            >
              Analytics
            </button>
            <button 
              onClick={() => page !== 'landing' && setPage(page)} 
              className={`capsule-nav-link ${page === 'compare' ? 'active' : ''}`}
            >
              Compare
            </button>
            <button 
              className="capsule-nav-link"
              onClick={handleBackToHome}
            >
              About
            </button>
          </nav>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-2.5 rounded-full border border-slate-800 light-theme:border-slate-200 text-slate-400 hover:text-slate-100 light-theme:hover:text-slate-800 bg-slate-900/30 light-theme:bg-slate-50 backdrop-blur-sm transition-all duration-300 hover:rotate-12 hover:scale-105 cursor-pointer flex-shrink-0"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4.5 h-4.5 text-amber-400 transition-transform duration-300" />
            ) : (
              <Moon className="w-4.5 h-4.5 text-emerald-650 transition-transform duration-300" />
            )}
          </button>
        </div>
      </header>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        
        {page === 'landing' && (
          <Landing 
            onAnalyze={handleAnalyze} 
            onCompare={handleCompare} 
            loading={loading} 
          />
        )}

        {page === 'dashboard' && (
          <Dashboard
            data={dashboardData}
            loading={loading}
            error={error}
            onSearch={handleAnalyze}
            onBack={handleBackToHome}
            onGoToCoach={() => setPage('coach')}
            onShare={() => setIsShareOpen(true)}
          />
        )}

        {page === 'compare' && (
          <>
            {loading ? (
              <div className="animate-pulse space-y-6">
                <div className="h-6 w-32 bg-slate-800 rounded"></div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-slate-900/40 border border-slate-850 h-36 rounded-2xl"></div>
                  <div className="bg-slate-900/40 border border-slate-850 h-36 rounded-2xl"></div>
                </div>
                <div className="bg-slate-900/40 border border-slate-850 h-96 rounded-2xl"></div>
              </div>
            ) : error ? (
              <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-8 text-center max-w-xl mx-auto space-y-4">
                <div className="inline-flex p-3 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-slate-100 light-theme:text-slate-800">Comparison Failed</h3>
                <p className="text-sm text-slate-400 light-theme:text-slate-655 leading-relaxed">{error}</p>
                <button
                  onClick={handleBackToHome}
                  className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer transition-colors"
                >
                  Back to Landing
                </button>
              </div>
            ) : comparisonData ? (
              <CompareView 
                data={comparisonData} 
                onBack={handleBackToHome} 
              />
            ) : null}
          </>
        )}

        {page === 'coach' && (
          <CoachPage handle={currentHandle} />
        )}

      </main>

      {/* Footer (Hide on Coach page) */}
      {page !== 'coach' && (
        <footer className="border-t border-slate-900 light-theme:border-slate-200/80 py-6 text-center text-xs text-slate-500 transition-colors">
          <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© {new Date().getFullYear()} AI Competitive Programming Coach. Powered by the Codeforces API.</p>
            <p className="flex items-center gap-1 font-semibold text-slate-455">
              <span>Built with React + Tailwind + Express</span>
            </p>
          </div>
        </footer>
      )}

      </div>
      
      {currentHandle && (
        <ShareModal 
          handle={currentHandle}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
        />
      )}
      <ProblemTimer handle={currentHandle} />
      {shouldShowOnboarding && onboardingData && (
        <OnboardingFlow
          data={onboardingData}
          track={onboardingTrack}
          onComplete={completeOnboarding}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <NotificationProvider>
      <ShortcutsProvider>
        <TimerProvider>
          <AppContent />
        </TimerProvider>
      </ShortcutsProvider>
    </NotificationProvider>
  );
}
