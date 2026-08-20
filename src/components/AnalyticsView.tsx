import React from 'react';
import {
  BarChart3,
  Flame,
  Clock,
  CheckCircle2,
  Trophy,
  Calendar,
  Sparkles,
  TrendingUp,
  Brain,
  BookOpen,
  ArrowUpRight,
} from 'lucide-react';
import { AnalyticsSummary, Subject, Task, StudentProfile } from '../types';
import { StorageService } from '../services/storage';

interface AnalyticsViewProps {
  analytics?: AnalyticsSummary;
  subjects?: Subject[];
  tasks?: Task[];
  profile?: StudentProfile;
  onNavigateToAI: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  analytics,
  subjects = [],
  tasks = [],
  profile,
  onNavigateToAI,
}) => {
  const effAnalytics = analytics || StorageService.getAnalyticsSummary();
  const totalCompletedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;
  const taskCompletionRate =
    totalTasks > 0 ? Math.round((totalCompletedTasks / totalTasks) * 100) : 0;

  const totalCurriculumTopics = subjects.reduce((acc, s) => acc + s.totalTopics, 0);
  const totalCompletedTopics = subjects.reduce((acc, s) => acc + s.completedTopics, 0);
  const curriculumRate =
    totalCurriculumTopics > 0
      ? Math.round((totalCompletedTopics / totalCurriculumTopics) * 100)
      : 0;

  const weeklyActivity = effAnalytics.weeklyActivity || [];
  const maxWeeklyHours = Math.max(...weeklyActivity.map((d) => d.hours), 4);

  return (
    <div id="analytics-view" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-sm">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Study Analytics & Progress</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time quantitative breakdown of your study routine, efficiency, and mastery.
          </p>
        </div>

        <button
          onClick={onNavigateToAI}
          className="inline-flex items-center gap-2 bg-pink-50 hover:bg-pink-100 text-pink-600 border border-pink-200 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-pink-500" />
          <span>Ask AI to Analyze Progress</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Weekly Hours */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Weekly Study Time</span>
            <div className="w-8 h-8 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900">{effAnalytics.weeklyHours}h</div>
            <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <span className="font-semibold text-pink-600">{effAnalytics.weeklyGoalProgressPercent}%</span>
              <span>of {effAnalytics.weeklyGoalHours}h weekly goal</span>
            </div>
          </div>
        </div>

        {/* Study Streak */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Active Streak</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
              <Flame className="w-4 h-4 fill-amber-400" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 flex items-baseline gap-1">
              <span>{effAnalytics.currentStreak}</span>
              <span className="text-xs font-semibold text-slate-400">days</span>
            </div>
            <div className="text-xs text-amber-600 font-semibold mt-1">
              Longest: {effAnalytics.longestStreak} days
            </div>
          </div>
        </div>

        {/* Best Study Day */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Best Study Day</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Trophy className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black text-slate-900 truncate">
              {effAnalytics.bestStudyDay?.day || 'None'}
            </div>
            <div className="text-xs text-emerald-600 font-semibold mt-1">
              {effAnalytics.bestStudyDay?.hours || 0} hours logged
            </div>
          </div>
        </div>

        {/* Most Studied Subject */}
        <div className="bg-white rounded-3xl p-5 border border-pink-100 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Top Focus Subject</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-lg sm:text-xl font-black text-slate-900 truncate" title={effAnalytics.mostStudiedSubject?.name || 'General'}>
              {effAnalytics.mostStudiedSubject?.name || 'General'}
            </div>
            <div className="text-xs text-purple-600 font-semibold mt-1">
              {effAnalytics.mostStudiedSubject?.hours || 0} hours total
            </div>
          </div>
        </div>
      </div>

      {/* Main Visuals Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Bar Chart & Daily Distribution (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Weekly Hours Bar Chart */}
          <div className="bg-white rounded-3xl p-6 border border-pink-100 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-pink-50">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Weekly Study Volume</h3>
                <p className="text-xs text-slate-500">Hours spent studying per day over the last 7 days</p>
              </div>
              <span className="text-xs font-bold bg-pink-50 text-pink-600 px-3 py-1 rounded-full border border-pink-200">
                {effAnalytics.weeklyHours} hrs Total
              </span>
            </div>

            <div className="mt-6 flex items-end justify-between gap-3 h-52 pt-8">
              {effAnalytics.weeklyActivity.map((dayItem, idx) => {
                const heightPercent = Math.max(10, Math.round((dayItem.hours / maxWeeklyHours) * 100));

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                    <div className="text-[11px] font-bold text-slate-600 bg-pink-50 px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                      {dayItem.hours}h
                    </div>
                    <div className="w-full max-w-[48px] bg-pink-50/70 rounded-2xl flex flex-col justify-end p-1.5 h-36 relative">
                      <div
                        className="w-full rounded-xl bg-pink-500 group-hover:bg-pink-600 shadow-xs shadow-pink-200 transition-all duration-500"
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <div className="text-center">
                      <span className="text-xs font-bold text-slate-700 block">{dayItem.day}</span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {dayItem.sessionsCount} sess
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subject Mastery Progress Bars */}
          <div className="bg-white rounded-3xl p-6 border border-pink-100 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base pb-3 border-b border-pink-50">
              Subject Study Hours & Completion
            </h3>

            <div className="mt-4 space-y-4">
              {effAnalytics.subjectProgress.map((sub) => (
                <div key={sub.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{sub.name}</span>
                    <span className="text-slate-500 font-semibold">
                      {sub.hours} hrs ({sub.completionPercent}% completed)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${sub.completionPercent}%`,
                        backgroundColor: sub.color || '#ec4899',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Col: AI Coach Insights & Rates */}
        <div className="space-y-6">
          {/* AI Habit Diagnosis Card */}
          <div className="bg-pink-600 text-white rounded-3xl p-6 shadow-xl shadow-pink-200 space-y-4 relative overflow-hidden">
            <div className="relative z-10 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
                  <Brain className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-bold text-base">AI Study Diagnosis</h3>
              </div>

              <p className="text-xs sm:text-sm text-pink-100 leading-relaxed">
                Your peak productivity day is <strong>{effAnalytics.bestStudyDay?.day || 'Today'}</strong>. You are currently investing the most hours into <strong>{effAnalytics.mostStudiedSubject?.name || 'your focus subjects'}</strong>.
              </p>

              <button
                onClick={onNavigateToAI}
                className="w-full py-2.5 px-4 rounded-xl bg-white text-pink-600 text-xs font-bold shadow-xs hover:bg-pink-50 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Get Full AI Study Strategy</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
            <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-pink-500/30 rounded-full blur-2xl pointer-events-none" />
          </div>

          {/* Efficiency Summary Cards */}
          <div className="bg-white rounded-3xl p-6 border border-pink-100 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base pb-3 border-b border-pink-50">
              Task Velocity
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Task Completion Rate</span>
                <span className="font-bold text-pink-600">{taskCompletionRate}%</span>
              </div>
              <div className="w-full bg-pink-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-pink-500 h-full rounded-full"
                  style={{ width: `${taskCompletionRate}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-2">
                <span className="text-slate-500 font-medium">Total Curriculum Topics Done</span>
                <span className="font-bold text-pink-600">
                  {totalCompletedTopics} / {totalCurriculumTopics} ({curriculumRate}%)
                </span>
              </div>
              <div className="w-full bg-pink-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-pink-500 h-full rounded-full"
                  style={{ width: `${curriculumRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
