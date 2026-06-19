import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  Search, 
  AlertCircle,
  BarChart2,
  Sparkles,
  Compass,
  Terminal,
  TrendingUp,
  Flame,
  Trophy
} from 'lucide-react';
import ProfileCard from '../components/ProfileCard';
import RatingChart from '../components/RatingChart';
import ContestTable from '../components/ContestTable';
import ProblemStats from '../components/ProblemStats';
import TagChart from '../components/TagChart';
import StrengthWeaknessPanel from '../components/StrengthWeaknessPanel';
import ActivityHeatmap from '../components/ActivityHeatmap';
import PracticeRoadmap from '../components/PracticeRoadmap';
import RecommendationEngine from '../components/RecommendationEngine';
import CodeReview from '../components/CodeReview';
import PerformancePrediction from '../components/PerformancePrediction';
import ShareButton from '../components/ShareButton';
import ShareModal from '../components/ShareModal';
import { fetchPrediction, getMotivation } from '../utils/api.js';
import { useInView } from '../hooks/useInView';

const AnimatedSection = ({ children, className = '' }) => {
  const [ref, inView] = useInView(0.1);
  return (
    <div ref={ref} className={`${className} ${inView ? 'animate-fadeInUp' : 'opacity-0'}`}>
      {children}
    </div>
  );
};

export default function Dashboard({ data, loading, error, onSearch, onBack, onGoToCoach }) {
  const [searchHandle, setSearchHandle] = useState('');
  const [recommendations, setRecommendations] = useState(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState(null);
  const [predictionResponse, setPredictionResponse] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionError, setPredictionError] = useState(null);
  const [motivationData, setMotivationData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); 
  const [isShareOpen, setIsShareOpen] = useState(false);

  const loadPrediction = async (handle, targetRating = null, horizon = 10) => {
    setPredictionLoading(true);
    setPredictionError(null);
    try {
      const result = await fetchPrediction(handle, targetRating, horizon);
      setPredictionResponse(result);
    } catch (err) {
      setPredictionError(err.message);
    } finally {
      setPredictionLoading(false);
    }
  };

  const handleCalculateGoal = async (targetRating, horizon) => {
    if (!data || !data.profile || !data.profile.handle) return;
    const result = await fetchPrediction(data.profile.handle, targetRating, horizon);
    setPredictionResponse(result);
    return result;
  };

  const fetchRecommendations = async (handle) => {
    setRecommendationsLoading(true);
    setRecommendationsError(null);
    try {
      const response = await fetch(`http://localhost:5000/api/recommendations/${encodeURIComponent(handle)}`);
      const recData = await response.json();
      if (!response.ok) {
        throw new Error(recData.error || 'Failed to fetch recommendations');
      }
      setRecommendations(recData);
    } catch (err) {
      setRecommendationsError(err.message);
    } finally {
      setRecommendationsLoading(false);
    }
  };

  useEffect(() => {
    if (data && data.profile && data.profile.handle) {
      fetchRecommendations(data.profile.handle);
      loadPrediction(data.profile.handle, null, 10);
      
      getMotivation(data.profile.handle)
        .then(res => setMotivationData(res))
        .catch(err => console.error("Motivation fetch error:", err));

      setActiveTab('overview');
    }
  }, [data]);

  // Handle keyboard shortcut section jumping with tab switching support
  useEffect(() => {
    const handleJumpEvent = (e) => {
      const { sectionNum } = e.detail;
      const tabMap = {
        1: 'overview',
        2: 'overview',
        3: 'overview',
        4: 'recommendations',
        5: 'review',
        6: 'prediction'
      };
      const sectionIds = [
        'section-rating', 
        'section-stats', 
        'section-tags',
        'section-recommend', 
        'section-review', 
        'section-predict'
      ];
      
      const targetTab = tabMap[sectionNum];
      if (targetTab) {
        setActiveTab(targetTab);
        
        // Let React render the tab contents before scrolling
        setTimeout(() => {
          const targetId = sectionIds[sectionNum - 1];
          const element = document.getElementById(targetId);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }
    };
    
    const handleRefreshEvent = () => {
      if (data && data.profile && data.profile.handle) {
        fetchRecommendations(data.profile.handle);
      }
    };

    window.addEventListener('shortcuts-jump-to-section', handleJumpEvent);
    window.addEventListener('shortcuts-refresh-recs', handleRefreshEvent);
    return () => {
      window.removeEventListener('shortcuts-jump-to-section', handleJumpEvent);
      window.removeEventListener('shortcuts-refresh-recs', handleRefreshEvent);
    };
  }, [data]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchHandle.trim()) {
      onSearch(searchHandle.trim());
      setSearchHandle('');
    }
  };

  return (
    <div className="space-y-6 pb-24 md:pb-12 max-w-[1200px] mx-auto w-full">
      {/* Header Search bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-4">
        <button
          onClick={onBack}
          disabled={loading}
          className="flex items-center gap-2 text-sm font-semibold text-[#94a3b8] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Home</span>
        </button>

        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full sm:max-w-md">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search handle..."
              value={searchHandle}
              onChange={(e) => setSearchHandle(e.target.value)}
              disabled={loading}
              className="w-full bg-[#111827] border border-[#1e2d45] text-white text-sm rounded-xl py-2 pl-10 pr-4 focus:border-[#10b981] outline-none transition-colors"
              required
            />
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#475569]" />
          </div>
          <button
            type="submit"
            disabled={loading || !searchHandle.trim()}
            className="flex items-center justify-center px-4 py-2 rounded-xl bg-gradient-to-br from-[#059669] to-[#10b981] text-black font-semibold text-sm hover:brightness-110 transition-all hover:scale-[1.02] disabled:opacity-70 disabled:hover:scale-100"
          >
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="h-[120px] skeleton"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-[300px] skeleton"></div>
            <div className="h-[300px] skeleton"></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-[250px] skeleton"></div>
            <div className="h-[250px] skeleton"></div>
          </div>
        </div>
      ) : error ? (
        <div className="card p-8 text-center max-w-xl mx-auto space-y-4 border-l-4 border-l-[#ef4444]">
          <div className="inline-flex p-3 rounded-full bg-[rgba(239,68,68,0.1)] text-[#ef4444]">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-white">Analysis Failed</h3>
          <p className="text-sm text-[#94a3b8] leading-relaxed">{error}</p>
          <button
            onClick={onBack}
            className="mt-2 px-6 py-2 rounded-xl bg-[#111827] border border-[#1e2d45] text-white font-semibold hover:border-[#243450] hover:bg-[#131d30] transition-colors"
          >
            Try Another Handle
          </button>
        </div>
      ) : data ? (
        <div className="space-y-6">
          
          {/* Subpage Navigation */}
          <div className="flex border-b border-[#1e2d45] overflow-x-auto gap-2 md:gap-4 no-scrollbar pb-px">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart2 },
              { id: 'roadmap', label: 'Practice Roadmap', icon: Compass },
              { id: 'recommendations', label: 'Smart Recommendations', icon: Sparkles },
              { id: 'review', label: 'AI Code Review', icon: Terminal },
              { id: 'prediction', label: 'Performance Prediction', icon: TrendingUp }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-3 px-4 text-sm font-semibold transition-all relative border-b-2 whitespace-nowrap ${
                    isActive
                      ? 'border-[#10b981] text-[#10b981]'
                      : 'border-transparent text-[#64748b] hover:text-[#94a3b8]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#10b981]' : 'text-[#475569]'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div key={activeTab}>
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {motivationData && (
                  <AnimatedSection className="flex flex-wrap gap-3">
                    <div className="flex items-center gap-2 bg-[#111827] border border-[#1e2d45] rounded-xl px-4 py-2">
                      <Flame className="w-4 h-4 text-[#f59e0b] animate-streakFlame" />
                      <span className="text-sm font-bold text-white">{motivationData.streak} day streak</span>
                    </div>
                    <button 
                      onClick={onGoToCoach}
                      className="flex items-center gap-2 bg-[#111827] border border-[#1e2d45] hover:border-[#f59e0b] hover:bg-[rgba(245,158,11,0.05)] rounded-xl px-4 py-2 transition-all group"
                    >
                      <Trophy className="w-4 h-4 text-[#f59e0b] group-hover:scale-110 transition-transform" />
                      <span className="text-sm font-bold text-white">{motivationData.achievements?.length || 0} achievements</span>
                    </button>
                  </AnimatedSection>
                )}

                <AnimatedSection>
                  <ProfileCard 
                    profile={data.profile} 
                    action={<ShareButton onClick={() => setIsShareOpen(true)} />}
                  />
                </AnimatedSection>

                <AnimatedSection className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                  <div id="section-rating" className="xl:col-span-7 scroll-mt-24">
                    <RatingChart 
                      contests={data.contests} 
                      predictionData={predictionResponse?.forecast}
                    />
                  </div>
                  <div id="section-stats" className="xl:col-span-5 scroll-mt-24">
                    <ProblemStats stats={data.stats} />
                  </div>
                </AnimatedSection>

                <AnimatedSection id="section-tags" className="grid grid-cols-1 lg:grid-cols-2 gap-6 scroll-mt-24">
                  <TagChart tagSummary={data.stats.tagSummary} />
                  <StrengthWeaknessPanel 
                    strengths={data.strengths} 
                    weaknesses={data.weaknesses} 
                  />
                </AnimatedSection>

                <AnimatedSection>
                  <ActivityHeatmap activityMap={data.activityMap} />
                </AnimatedSection>

                <AnimatedSection>
                  <ContestTable contestTable={data.contestTable} />
                </AnimatedSection>
              </div>
            )}

            {activeTab === 'roadmap' && (
              <AnimatedSection>
                <PracticeRoadmap roadmap={data.roadmap} handle={data.profile.handle} />
              </AnimatedSection>
            )}

            {activeTab === 'recommendations' && (
              <AnimatedSection id="section-recommend" className="scroll-mt-24">
                <RecommendationEngine
                  data={recommendations}
                  loading={recommendationsLoading}
                  error={recommendationsError}
                  onRefresh={() => data && data.profile && fetchRecommendations(data.profile.handle)}
                />
              </AnimatedSection>
            )}

            {activeTab === 'review' && (
              <AnimatedSection id="section-review" className="scroll-mt-24">
                <CodeReview handle={data.profile.handle} alwaysOpen={true} />
              </AnimatedSection>
            )}

            {activeTab === 'prediction' && (
              <AnimatedSection id="section-predict" className="scroll-mt-24">
                <PerformancePrediction 
                  handle={data.profile.handle}
                  weakTags={data.weaknesses}
                  currentRating={data.profile.rating}
                  predictionData={predictionResponse}
                  predictionLoading={predictionLoading}
                  predictionError={predictionError}
                  onCalculateGoal={handleCalculateGoal}
                  alwaysOpen={true}
                />
              </AnimatedSection>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center text-[#64748b] py-24">No data loaded.</div>
      )}
      {data && data.profile && (
        <ShareModal 
          handle={data.profile.handle}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </div>
  );
}
