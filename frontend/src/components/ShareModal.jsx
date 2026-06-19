import React, { useState } from 'react';
import { X, Download, Copy, ExternalLink, Loader2, Sparkles } from 'lucide-react';
import { getShareCardUrl } from '../utils/api';
import { useNotification } from '../context/NotificationContext';

export default function ShareModal({ handle, isOpen, onClose }) {
  const [loading, setLoading] = useState(true);
  const { addToast } = useNotification();

  if (!isOpen) return null;

  const imageUrl = getShareCardUrl(handle);
  const shareUrl = `${window.location.origin}/share/${handle}`;

  const handleDownload = async () => {
    try {
      addToast({
        type: 'info',
        title: 'Preparing Download',
        message: 'Generating your custom stats card PNG...'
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
    } catch (error) {
      console.error(error);
      addToast({
        type: 'error',
        title: 'Download Failed',
        message: 'Failed to download your stats card. Please try again.'
      });
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl).then(() => {
      addToast({
        type: 'success',
        title: 'Link Copied',
        message: 'Public profile link copied to clipboard!'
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-[#0a0f1a]/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative w-full max-w-2xl bg-[#0d1424] border border-[#1e2d45] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.7)] p-6 z-10 overflow-hidden animate-fadeInUp">
        {/* Decorative Grid Background */}
        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />
        
        {/* Header */}
        <div className="flex items-center justify-between mb-5 relative z-10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#10b981]" />
            <h3 className="text-lg font-bold text-white tracking-wide">Share Your Profile</h3>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Card Image Area */}
        <div className="relative w-full aspect-[900/500] rounded-xl border border-[#1e2d45] bg-[#0a0f1a] overflow-hidden flex items-center justify-center mb-6 shadow-inner">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-400 bg-[#0a0f1a]">
              <Loader2 className="w-8 h-8 text-[#10b981] animate-spin" />
              <p className="text-[13px] font-medium animate-pulse">Generating card preview...</p>
            </div>
          )}
          
          <img
            src={`${imageUrl}?t=${Date.now()}`}
            alt="CP Coach Share Card"
            onLoad={() => setLoading(false)}
            className={`w-full h-full object-cover transition-opacity duration-300 ${loading ? 'opacity-0' : 'opacity-100'}`}
          />
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row gap-3 relative z-10">
          <button
            onClick={handleDownload}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#10b981] to-[#34d399] hover:from-[#34d399] hover:to-[#10b981] disabled:opacity-50 disabled:cursor-not-allowed text-[14px] font-bold text-[#0a0f1a] transition-all cursor-pointer shadow-lg shadow-emerald-950/20 active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            Download PNG Card
          </button>
          
          <button
            onClick={handleCopyLink}
            className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 border border-[#1e2d45] hover:bg-slate-850 text-[14px] font-semibold text-white hover:border-slate-700 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Copy className="w-4 h-4 text-[#06b6d4]" />
            Copy Share Link
          </button>

          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-transparent border border-[#1e2d45] hover:bg-slate-900/50 hover:border-[#243450] text-[13px] font-medium text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <span>Preview Page</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
