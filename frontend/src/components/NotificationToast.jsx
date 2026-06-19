import React, { useEffect, useState } from 'react';
import { useNotification } from '../context/NotificationContext';
import { Trophy, Flame, MessageCircle, Info, X, CheckCircle, AlertTriangle } from 'lucide-react';

const ToastItem = ({ toast, removeToast }) => {
  const [progress, setProgress] = useState(100);
  
  useEffect(() => {
    // 5000ms duration
    const duration = 5000;
    const intervalTime = 10;
    const steps = duration / intervalTime;
    const decrement = 100 / steps;
    
    let currentProgress = 100;
    const interval = setInterval(() => {
      currentProgress -= decrement;
      setProgress(Math.max(0, currentProgress));
      
      if (currentProgress <= 0) {
        clearInterval(interval);
      }
    }, intervalTime);
    
    return () => clearInterval(interval);
  }, []);

  let colors = '';
  let Icon = Info;
  let progressColor = '';

  switch (toast.type) {
    case 'achievement':
      colors = 'border-[rgba(245,158,11,0.3)] bg-[#0d1424]';
      Icon = Trophy;
      progressColor = 'bg-[#f59e0b]';
      break;
    case 'streak':
      colors = 'border-[rgba(234,88,12,0.3)] bg-[#0d1424]';
      Icon = Flame;
      progressColor = 'bg-[#ea580c]';
      break;
    case 'motivation':
      colors = 'border-[rgba(6,182,212,0.3)] bg-[#0d1424]';
      Icon = MessageCircle;
      progressColor = 'bg-[#06b6d4]';
      break;
    case 'success':
      colors = 'border-[rgba(16,185,129,0.3)] bg-[#0d1424]';
      Icon = CheckCircle;
      progressColor = 'bg-[#10b981]';
      break;
    case 'error':
      colors = 'border-[rgba(239,68,68,0.3)] bg-[#0d1424]';
      Icon = AlertTriangle;
      progressColor = 'bg-[#ef4444]';
      break;
    default:
      colors = 'border-[#1e2d45] bg-[#0d1424]';
      progressColor = 'bg-[#10b981]';
  }

  const getIconColor = () => {
    if (toast.type === 'achievement') return 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)]';
    if (toast.type === 'streak') return 'text-[#ea580c] bg-[rgba(234,88,12,0.1)]';
    if (toast.type === 'motivation') return 'text-[#06b6d4] bg-[rgba(6,182,212,0.1)]';
    if (toast.type === 'success') return 'text-[#10b981] bg-[rgba(16,185,129,0.1)]';
    if (toast.type === 'error') return 'text-[#ef4444] bg-[rgba(239,68,68,0.1)]';
    return 'text-[#10b981] bg-[rgba(16,185,129,0.1)]';
  };

  return (
    <div
      className={`relative rounded-xl border p-4 flex items-start gap-3 shadow-[0_10px_30px_rgba(0,0,0,0.5)] overflow-hidden animate-slideInRight ${colors}`}
    >
      <div className={`p-2 rounded-full shrink-0 ${getIconColor()}`}>
        <Icon size={18} />
      </div>
      
      <div className="flex-1 min-w-0 pt-0.5 z-10 pb-1">
        {toast.title && <h4 className="font-bold text-[14px] text-white mb-1 leading-tight">{toast.title}</h4>}
        <p className="text-[12px] text-[#94a3b8] leading-relaxed">{toast.message}</p>
      </div>
      
      <button 
        onClick={() => removeToast(toast.id)}
        className="text-[#64748b] hover:text-white p-1 shrink-0 z-10 transition-colors"
      >
        <X size={14} />
      </button>

      {/* Progress Bar */}
      <div className="absolute bottom-0 left-0 h-[3px] bg-[#1e2d45] w-full">
        <div 
          className={`h-full ${progressColor}`}
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    </div>
  );
};

export default function NotificationToast() {
  const { toasts, removeToast } = useNotification();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 max-w-sm w-full">
      {toasts.slice(0, 3).map((toast) => (
        <ToastItem key={toast.id} toast={toast} removeToast={removeToast} />
      ))}
    </div>
  );
}
