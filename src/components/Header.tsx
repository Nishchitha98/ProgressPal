import React from 'react';
import { Flame, Clock, Sparkles, Plus, BookOpen } from 'lucide-react';
import { StudentProfile, AnalyticsSummary } from '../types';

interface HeaderProps {
  profile: StudentProfile;
  analytics?: AnalyticsSummary;
  activeTab?: string;
  onOpenQuickTask: () => void;
  onOpenAITask?: () => void;
  onOpenAiTask?: () => void;
  onNavigateToTimer?: () => void;
  onNavigate?: (tab: any) => void;
  timerRunning?: boolean;
  timerSecondsLeft?: number;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  analytics,
  onOpenQuickTask,
  onOpenAITask,
  onOpenAiTask,
  onNavigateToTimer,
  onNavigate,
  timerRunning,
  timerSecondsLeft,
}) => {
  const currentStreak = analytics?.currentStreak ?? 5;
  const handleOpenAiTask = onOpenAITask || onOpenAiTask || (() => {});
  const handleGoToTimer = onNavigateToTimer || (() => onNavigate?.('timer'));

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header id="main-header" className="bg-white/90 backdrop-blur-md border-b border-pink-100 sticky top-0 z-30 px-4 sm:px-6 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Logo & Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-pink-400 rounded-lg flex items-center justify-center text-white font-bold text-base shadow-sm">
            P
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xl tracking-tight text-pink-600">Progress Pal AI</span>
            </div>
            <p className="text-xs text-slate-500 font-normal hidden sm:block">
              {todayFormatted} • Personalized Student Assistant
            </p>
          </div>
        </div>

        {/* Action Controls & Stats */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Active Pomodoro Timer Chip */}
          {timerSecondsLeft !== undefined && (
            <button
              id="header-timer-chip"
              onClick={handleGoToTimer}
              className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                timerRunning
                  ? 'bg-pink-50 text-pink-600 border-pink-200 animate-pulse'
                  : 'bg-slate-50 text-slate-600 border-pink-50 hover:bg-pink-50 hover:text-pink-600'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-pink-500" />
              <span>{formatTimer(timerSecondsLeft)}</span>
              <span className="text-[10px] bg-white px-1.5 py-0.5 rounded-md border border-pink-100 text-pink-600 font-bold">
                {timerRunning ? 'Studying' : 'Timer'}
              </span>
            </button>
          )}

          {/* Streak Indicator */}
          <div
            id="header-streak-badge"
            className="flex items-center gap-1.5 bg-pink-50 border border-pink-100 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800 shadow-xs"
            title={`${currentStreak} day study streak!`}
          >
            <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span className="text-pink-600 font-black">{currentStreak}</span>
            <span className="text-slate-500 font-medium text-[11px] hidden xs:inline">Day Streak</span>
          </div>

          {/* Quick AI Task Button */}
          <button
            id="header-ai-task-btn"
            onClick={handleOpenAiTask}
            className="hidden sm:inline-flex items-center gap-1.5 bg-pink-50 hover:bg-pink-100 text-pink-600 border border-pink-200/80 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-pink-500" />
            <span>AI Quick Task</span>
          </button>

          {/* Add Task Button */}
          <button
            id="header-add-task-btn"
            onClick={onOpenQuickTask}
            className="flex items-center gap-1.5 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2 rounded-xl font-semibold text-xs shadow-md shadow-pink-200 transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Task</span>
          </button>

          {/* Student Profile Pill */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-pink-100">
            <div className="w-9 h-9 rounded-full bg-pink-200 text-pink-700 flex items-center justify-center font-bold text-xs">
              {profile?.name ? profile.name.charAt(0) : 'S'}
            </div>
            <div className="hidden lg:block text-left">
              <p className="text-xs font-bold text-slate-800 leading-tight truncate max-w-[100px]">{profile?.name || 'Student'}</p>
              <p className="text-[10px] text-slate-400 leading-tight truncate max-w-[100px]">{profile?.major || 'Student'}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
