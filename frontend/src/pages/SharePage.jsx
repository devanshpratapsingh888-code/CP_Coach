import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  Sparkles, 
  Download, 
  Copy, 
  Flame, 
  Trophy,
  AlertCircle,
  Loader2
} from 'lucide-react';
import ProfileCard from '../components/ProfileCard';
import RatingChart from '../components/RatingChart';
import ProblemStats from '../components/ProblemStats';
import TagChart from '../components/TagChart';
import StrengthWeaknessPanel from '../components/StrengthWeaknessPanel';
import ActivityHeatmap from '../components/ActivityHeatmap';
import ContestTable from '../components/ContestTable';

// Skeletons
import SkeletonProfileCard from '../components/SkeletonProfileCard';
import SkeletonRatingChart from '../components/SkeletonRatingChart';

import { fetchShareData, getShareCardUrl } from '../utils/api';
import { useNotification } from '../context/NotificationContext';

export default function SharePage({ handle }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageLoading, setImageLoading] = useState(true);
  const { addToast } = useNotification();

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const shareData = await fetchShareData(handle);
        setData(shareData);
      } catch (err) {
        console.error(err);
        setError(err.message || 'Failed to load user profile statistics');
      } finally {
        setLoading(false);
      }
    }
    if (handle) {
      loadData();
    }
  }, [handle]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0f1a] text-slate-100 flex flex-col">
        {/* Header */}
        <header className="border-b border-[#1e2d45] bg-[#0d1424]/80 backdrop-blur-md sticky top-0 z-30">
          <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2 font-bold text-white text-md">
              <Sparkles className="w-5 h-5 text-[#10b981]" />
              <span>AI CP Coach</span>
            </a>
          </div>
        </header>

        {/* Content Skeleton */}
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-8">
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 text-[#10b981] animate-spin" />
              <p className="text-slate-400 text-sm animate-pulse">Loading public profile stats...</p>
            </div>
          </div>
          <SkeletonProfileCard />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <SkeletonRatingChart />
            <div className="h-[280px] bg-[#0d1424] border border-[#1e2d45] rounded-2xl animate-pulse"></div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#0a0f1a] text-slate-100 flex flex-col">
        <header className="border-b border-[#1e2d45] bg-[#0d1424]/80 backdrop-blur-md sticky top-0 z-30">
          <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2 font-bold text-white text-md">
              <Sparkles className="w-5 h-5 text-[#10b981]" />
              <span>AI CP Coach</span>
            </a>
          </div>
        </header>

        <main className="flex-1 max-w-md w-full mx-auto px-4 flex flex-col items-center justify-center text-center space-y-6">
          <div className="p-4 rounded-full bg-[rgba(239,68,68,0.1)] text-[#ef4444]">
            <AlertCircle className="w-12 h-12" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white">Profile Not Found</h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              {error || `We couldn't retrieve the statistics for Codeforces handle "${handle}".`}
            </p>
          </div>
          <a
            href="/"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-slate-900 border border-[#1e2d45] text-white font-semibold hover:border-slate-700 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Go to Homepage</span>
          </a>
        </main>
      </div>
    );
  }

  const imageUrl = getShareCardUrl(handle);
  const shareUrl = window.location.href;

  const handleDownload = async () => {
    try {
      addToast({
        type: 'info',
        title: 'Preparing Download',
        message: 'Generating stats card PNG...'
      });
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${handle}_coach_stats.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      addToast({
        type: 'success',
        title: 'Download Successful',
        message: 'Stats card PNG saved to your downloads.'
      });
    } catch (err) {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Download Failed',
        message: 'Failed to download stats card.'
      });
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      addToast({
        type: 'success',
        title: 'Link Copied',
        message: 'Profile link copied to clipboard!'
      });
    }).catch(err => {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Copy Failed',
        message: 'Could not copy link to clipboard.'
      });
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0f1a] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-[#1e2d45] bg-[#0d1424]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 font-bold text-white text-md">
            <Sparkles className="w-5 h-5 text-[#10b981]" />
            <span>AI CP Coach</span>
          </a>
          <a
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors"
          >
            <span>Create Your Own</span>
          </a>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-8">
        
        {/* Intro Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-br from-[#0d1424] to-[#0a0f1a] border border-[#1e2d45]">
          <div>
            <h2 className="text-xl font-bold text-white">Competitive Programming Dashboard</h2>
            <p className="text-xs text-slate-400 mt-1 font-medium">Public read-only profile stats shared by user.</p>
          </div>
          <div className="flex gap-2.5">
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10b981] hover:brightness-110 text-xs font-bold text-[#0a0f1a] transition-all cursor-pointer shadow-md"
            >
              <Download className="w-3.5 h-3.5" />
              Download PNG
            </button>
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 border border-slate-850 hover:border-slate-850 text-xs font-semibold text-white transition-all cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[#06b6d4]" />
              Copy URL
            </button>
          </div>
        </div>

        {/* Share Card Visual Section */}
        <div className="bg-[#0d1424] border border-[#1e2d45] rounded-2xl overflow-hidden shadow-xl">
          <div className="px-5 py-4 border-b border-[#1e2d45] flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Share Card Visual</span>
            <span className="text-[10px] text-[#10b981] bg-[rgba(16,185,129,0.1)] px-2 py-0.5 rounded font-mono">900x500</span>
          </div>
          <div className="aspect-[900/500] w-full bg-slate-950 flex items-center justify-center relative">
            {imageLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950 text-slate-400">
                <Loader2 className="w-8 h-8 text-[#10b981] animate-spin" />
                <span className="text-xs font-semibold">Generating visual stats card...</span>
              </div>
            )}
            <img
              src={`${imageUrl}?t=${Date.now()}`}
              alt={`${handle}'s stats card`}
              onLoad={() => setImageLoading(false)}
              className={`w-full h-full object-cover transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
            />
          </div>
        </div>

        {/* Motivation/Streaks Header widgets */}
        <div className="flex flex-wrap gap-3">
          {data.streak > 0 && (
            <div className="flex items-center gap-2 bg-[#111827] border border-[#1e2d45] rounded-xl px-4 py-2">
              <Flame className="w-4 h-4 text-[#ea580c] animate-streakFlame" />
              <span className="text-sm font-bold text-white">{data.streak} day streak</span>
            </div>
          )}
          {data.achievements && data.achievements.length > 0 && (
            <div className="flex items-center gap-2 bg-[#111827] border border-[#1e2d45] rounded-xl px-4 py-2">
              <Trophy className="w-4 h-4 text-[#f59e0b]" />
              <span className="text-sm font-bold text-white">{data.achievements.length} achievements</span>
            </div>
          )}
        </div>

        {/* Profile Card */}
        <ProfileCard profile={data.profile} />

        {/* Performance & Solved Count Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7">
            <RatingChart contests={data.contests} />
          </div>
          <div className="xl:col-span-5">
            <ProblemStats stats={data.stats} />
          </div>
        </div>

        {/* Tags, Strengths & Weaknesses */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TagChart tagSummary={data.stats.tagSummary} />
          <StrengthWeaknessPanel 
            strengths={data.strengths} 
            weaknesses={data.weaknesses} 
          />
        </div>

        {/* Activity Heatmap */}
        <ActivityHeatmap activityMap={data.activityMap} />

        {/* Achievements Grid if available */}
        {data.achievements && data.achievements.length > 0 && (
          <div className="bg-[#0d1424] border border-[#1e2d45] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#f59e0b]" />
              <h3 className="text-md font-bold text-white">Unlocked Achievements</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.achievements.map((ach) => (
                <div key={ach.id || ach.title} className="flex gap-3 p-3 rounded-xl bg-[#111827] border border-[#1e2d45]">
                  <div className="p-2 bg-[rgba(245,158,11,0.08)] text-[#f59e0b] rounded-lg h-fit shrink-0">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{ach.title}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{ach.description}</p>
                    {ach.unlocked_at && (
                      <span className="text-[10px] text-slate-500 mt-2 block font-mono">
                        Unlocked {new Date(ach.unlocked_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Contests Table */}
        <ContestTable contestTable={data.contestTable} />

      </main>

      {/* Footer */}
      <footer className="border-t border-[#1e2d45] py-8 text-center text-xs text-slate-500 bg-[#0a0f1a]">
        <p>© {new Date().getFullYear()} AI CP Coach. Built for competitive programming acceleration.</p>
      </footer>
    </div>
  );
}
