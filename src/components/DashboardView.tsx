import React from 'react';
import {
  Sparkles,
  CheckCircle2,
  Clock,
  Flame,
  Target,
  ArrowRight,
  TrendingUp,
  BookOpen,
  Calendar,
  Play,
  Check,
  Plus,
  AlertCircle,
} from 'lucide-react';
import {
  StudentProfile,
  Task,
  Subject,
  StudySession,
  StudyPlan,
  AnalyticsSummary,
  StudentData,
} from '../types';
import { StorageService } from '../services/storage';
import confetti from 'canvas-confetti';

interface DashboardViewProps {
  profile?: StudentProfile;
  subjects?: Subject[];
  tasks?: Task[];
  sessions?: StudySession[];
  analytics?: AnalyticsSummary;
  studentData?: StudentData;
  currentPlan?: StudyPlan;
  onToggleTask: (id: string) => void;
  onNavigateTab?: (tab: any) => void;
  onNavigate?: (tab: any) => void;
  onGeneratePlan?: () => void;
  onApplyStudyPlan?: (plan: StudyPlan) => void;
  onTogglePlanItem: (id: string) => void;
  onStartSessionForSubject: (subjectId: string) => void;
  onOpenQuickTask?: () => void;
  onOpenAddTask?: () => void;
  onOpenAiTask?: () => void;
  onOpenAITask?: () => void;
  isGeneratingPlan?: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  subjects,
  tasks,
  sessions,
  analytics,
  studentData,
  currentPlan,
  onToggleTask,
  onNavigateTab,
  onNavigate,
  onGeneratePlan,
  onApplyStudyPlan,
  onTogglePlanItem,
  onStartSessionForSubject,
  onOpenQuickTask,
  onOpenAddTask,
  onOpenAiTask,
  onOpenAITask,
  isGeneratingPlan = false,
}) => {
  const effProfile = profile || studentData?.profile || {
    name: 'Student',
    avatarSeed: '1',
    dailyGoalMinutes: 180,
    weeklyGoalMinutes: 1200,
    pomodoroFocusMinutes: 25,
    pomodoroShortBreakMinutes: 5,
    pomodoroLongBreakMinutes: 15,
    soundEnabled: true,
    autoStartBreaks: false,
  };
  const effSubjects = subjects || studentData?.subjects || [];
  const effTasks = tasks || studentData?.tasks || [];
  const effSessions = sessions || studentData?.sessions || [];
  const effAnalytics = analytics || StorageService.getAnalyticsSummary();
  const effPlan = currentPlan || studentData?.currentPlan;

  const navigate = onNavigateTab || onNavigate || (() => {});
  const openQuickTask = onOpenQuickTask || onOpenAddTask || (() => {});
  const openAiTask = onOpenAiTask || onOpenAITask || (() => navigate('ai'));

  const todayStr = new Date().toISOString().split('T')[0];
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const todayTasks = effTasks.filter(
    (t) => t.dueDate === todayStr || (!t.completed && t.dueDate < todayStr)
  );
  const pendingTodayTasks = todayTasks.filter((t) => !t.completed);
  const completedTodayTasks = effTasks.filter(
    (t) => t.completed && t.completedAt && t.completedAt.startsWith(todayStr)
  );

  const handleTaskCheck = (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleTask(taskId);
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#ec4899', '#f43f5e', '#fb7185', '#a855f7'],
    });
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'low':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  return (
    <div id="dashboard-view" className="space-y-6">
      {/* Top Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-6 border border-pink-100 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Welcome back, {effProfile.name}! 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {todayFormatted} • You're on a <span className="font-bold text-pink-600">{effAnalytics.currentStreak}-day streak</span>!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onGeneratePlan && (
            <button
              id="dashboard-generate-plan-btn"
              onClick={onGeneratePlan}
              disabled={isGeneratingPlan}
              className="flex items-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-md shadow-pink-200 transition-all cursor-pointer disabled:opacity-70 active:scale-95"
            >
              <Sparkles className={`w-4 h-4 ${isGeneratingPlan ? 'animate-spin' : ''}`} />
              <span>{isGeneratingPlan ? 'Generating...' : "Generate Today's Plan"}</span>
            </button>
          )}

          <button
            id="dashboard-ask-ai-btn"
            onClick={() => navigate('ai')}
            className="flex items-center gap-1.5 bg-pink-50 hover:bg-pink-100 text-pink-600 border border-pink-200 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-all cursor-pointer"
          >
            <span>AI Assistant</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Overview Cards - Vibrant Palette 4-col Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Study Hours */}
        <div className="bg-white p-4 rounded-2xl border border-pink-50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Study Hours</p>
            <div className="w-7 h-7 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-pink-600">
              {effAnalytics.todayHours} <span className="text-xs font-normal text-slate-400">hrs</span>
            </p>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>Goal: {Math.round(effProfile.dailyGoalMinutes / 60)}h</span>
              <span className="font-semibold text-pink-600">{effAnalytics.dailyGoalProgressPercent}%</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden">
              <div
                className="bg-pink-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${effAnalytics.dailyGoalProgressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* 2. Tasks Done */}
        <div className="bg-white p-4 rounded-2xl border border-pink-50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Tasks Done</p>
            <div className="w-7 h-7 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-pink-600">
              {effAnalytics.tasksCompletedToday}<span className="text-xs font-normal text-slate-400">/{effTasks.length}</span>
            </p>
            <p className="text-xs text-slate-500 mt-2">
              <span className="font-semibold text-slate-700">{effAnalytics.totalPendingTasks}</span> tasks pending
            </p>
          </div>
        </div>

        {/* 3. Weekly Goal */}
        <div className="bg-white p-4 rounded-2xl border border-pink-50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Weekly Goal</p>
            <div className="w-7 h-7 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center">
              <Target className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-pink-600">{effAnalytics.weeklyGoalProgressPercent}%</p>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>{effAnalytics.weeklyHours} of {effAnalytics.weeklyGoalHours} hrs</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden">
              <div
                className="bg-pink-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${effAnalytics.weeklyGoalProgressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* 4. Streak / Next Session */}
        <div className="bg-white p-4 rounded-2xl border border-pink-50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Study Streak</p>
            <div className="w-7 h-7 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center">
              <Flame className="w-3.5 h-3.5 fill-pink-500 text-pink-500" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-2xl font-black text-pink-600">
              {effAnalytics.currentStreak} <span className="text-xs font-normal text-slate-400">days</span>
            </p>
            <p className="text-xs text-slate-500 mt-2">
              Best record: <span className="font-semibold text-slate-700">{effAnalytics.longestStreak} days</span>
            </p>
          </div>
        </div>
      </div>

      {/* AI Study Plan Banner (if generated) */}
      {effPlan && (
        <div id="dashboard-active-plan" className="bg-white border-2 border-pink-200/90 rounded-3xl p-5 sm:p-6 shadow-sm relative">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-pink-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-gray-900">Today's AI Study Plan</h2>
                  <span className="text-xs bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full font-semibold">
                    Focus: {effPlan.dailyFocusSubject}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{effPlan.summary}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-500">
                Est. {Math.round(effPlan.totalEstimatedMinutes / 60 * 10) / 10} hrs total
              </span>
              <button
                onClick={() => navigate('ai')}
                className="text-xs text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>Details in AI Assistant</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            {effPlan.items.map((item) => (
              <div
                key={item.id}
                onClick={() => onTogglePlanItem(item.id)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  item.completed
                    ? 'bg-pink-50/40 border-pink-200 text-gray-400'
                    : 'bg-white border-pink-100 hover:border-pink-300 shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${
                      item.completed ? 'text-gray-400' : 'text-pink-600'
                    }`}>
                      {item.subject}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${getPriorityBadge(item.priority)}`}>
                      {item.priority}
                    </span>
                  </div>
                  <h4 className={`text-xs font-semibold mt-1 line-clamp-2 ${item.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                    {item.topic}
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-1 line-clamp-2">{item.reasoning}</p>
                </div>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-gray-500">
                    <Clock className="w-3 h-3 text-pink-500" />
                    <span>{item.durationMinutes} min</span>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${
                      item.completed
                        ? 'bg-pink-500 border-pink-500 text-white'
                        : 'border-gray-300 hover:border-pink-500'
                    }`}
                  >
                    {item.completed && <Check className="w-3.5 h-3.5" />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Today's Tasks & Subject Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Today's Tasks & Weekly Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Today's Tasks */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 text-base">Today's Focus Tasks</h3>
                <span className="bg-pink-100 text-pink-700 text-xs px-2 py-0.5 rounded-full font-semibold">
                  {pendingTodayTasks.length} pending
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="dashboard-add-task-btn"
                  onClick={openQuickTask}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-pink-600 hover:text-pink-700 hover:bg-pink-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
                <button
                  onClick={() => navigate('tasks')}
                  className="text-xs text-gray-500 hover:text-pink-600 font-semibold cursor-pointer"
                >
                  View All ({effTasks.length})
                </button>
              </div>
            </div>

            {/* Task Items */}
            <div className="mt-4 space-y-2.5">
              {todayTasks.length === 0 ? (
                <div className="text-center py-8 text-gray-400 space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-xs font-medium">All caught up for today!</p>
                  <button
                    onClick={openQuickTask}
                    className="text-xs text-pink-600 font-semibold hover:underline cursor-pointer"
                  >
                    + Add a study task
                  </button>
                </div>
              ) : (
                todayTasks.map((task) => {
                  const subject = effSubjects.find((s) => s.id === task.subjectId);

                  return (
                    <div
                      key={task.id}
                      onClick={(e) => handleTaskCheck(task.id, e)}
                      className={`group p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        task.completed
                          ? 'bg-gray-50/70 border-gray-200 text-gray-400'
                          : 'bg-white border-pink-100/90 hover:border-pink-300 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={(e) => handleTaskCheck(task.id, e)}
                          className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all shrink-0 cursor-pointer ${
                            task.completed
                              ? 'bg-pink-500 border-pink-500 text-white'
                              : 'border-gray-300 group-hover:border-pink-400 bg-white'
                          }`}
                        >
                          {task.completed && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                              style={{
                                backgroundColor: subject ? `${subject.color}15` : '#fce7f3',
                                color: subject ? subject.color : '#db2777',
                              }}
                            >
                              {task.subjectName}
                            </span>
                            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-semibold border ${getPriorityBadge(task.priority)}`}>
                              {task.priority}
                            </span>
                          </div>
                          <p className={`text-xs sm:text-sm font-medium mt-1 truncate ${
                            task.completed ? 'line-through text-gray-400' : 'text-gray-800'
                          }`}>
                            {task.title}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
                          <Clock className="w-3 h-3 text-pink-400" />
                          {task.durationMinutes}m
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Weekly Study Activity Chart */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-900 text-base">Weekly Study Activity</h3>
                <p className="text-xs text-gray-500">Daily hours logged across the past 7 days</p>
              </div>
              <button
                onClick={() => navigate('analytics')}
                className="text-xs text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-6 flex items-end justify-between gap-2 h-40 pt-6">
              {effAnalytics.weeklyActivity.map((dayItem, idx) => {
                const maxDay = Math.max(...effAnalytics.weeklyActivity.map((d) => d.hours), 4);
                const heightPercent = Math.max(12, Math.round((dayItem.hours / maxDay) * 100));
                const isToday = dayItem.date === todayStr;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                    <span className="text-[10px] font-semibold text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity">
                      {dayItem.hours}h
                    </span>
                    <div className="w-full max-w-[36px] bg-pink-50 rounded-xl flex flex-col justify-end p-1 h-28 relative">
                      <div
                        className={`w-full rounded-lg transition-all duration-500 ${
                          isToday
                            ? 'bg-gradient-to-t from-pink-500 to-rose-400 shadow-sm shadow-pink-300'
                            : dayItem.hours > 0
                            ? 'bg-pink-300 group-hover:bg-pink-400'
                            : 'bg-transparent'
                        }`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>
                    <span className={`text-xs font-semibold ${isToday ? 'text-pink-600 font-bold' : 'text-gray-500'}`}>
                      {dayItem.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Quick Pomodoro & Subject Progress */}
        <div className="space-y-6">
          {/* Vibrant Pomodoro Quick Widget */}
          <div className="bg-pink-600 p-6 rounded-3xl text-white shadow-xl shadow-pink-200 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-pink-200 text-xs font-bold uppercase mb-2 tracking-widest">Pomodoro Focus</p>
              <h2 className="text-4xl font-black mb-2 tabular-nums">
                {effProfile.pomodoroFocusMinutes || 25}:00
              </h2>
              <p className="text-pink-100 text-xs mb-5">
                Target Subject: <span className="font-bold text-white">{effSubjects[0]?.name || 'Study Focus'}</span>
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => navigate('timer')}
                  className="bg-white text-pink-600 px-4 py-2 rounded-xl font-bold text-xs shadow-md transition-all hover:bg-pink-50 cursor-pointer active:scale-95 flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-pink-600" />
                  <span>Start Session</span>
                </button>
                <button
                  onClick={() => navigate('timer')}
                  className="bg-pink-500/60 hover:bg-pink-500 text-white px-3 py-2 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
                >
                  Open Timer
                </button>
              </div>
            </div>
            <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-pink-500/30 rounded-full blur-2xl pointer-events-none" />
          </div>

          {/* Subject Progress Summary */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-pink-50">
              <h3 className="font-bold text-slate-900 text-base">Today's Progress</h3>
              <button
                onClick={() => navigate('subjects')}
                className="text-xs text-pink-600 hover:text-pink-700 font-semibold hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {effSubjects.slice(0, 4).map((subject) => {
                const percent =
                  subject.totalTopics > 0
                    ? Math.round((subject.completedTopics / subject.totalTopics) * 100)
                    : 0;

                return (
                  <div key={subject.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subject.color }}
                        />
                        <span className="font-semibold text-slate-700 truncate">
                          {subject.name}
                        </span>
                      </div>
                      <span className="text-pink-600 font-bold shrink-0">
                        {percent}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: subject.color || '#ec4899',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Activity Log */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-sm">
            <h3 className="font-bold text-slate-900 text-base pb-3 border-b border-pink-50">
              Recent Activity
            </h3>

            <div className="mt-4 space-y-3">
              {sessions.length === 0 ? (
                <p className="text-xs text-slate-400">No sessions logged yet today.</p>
              ) : (
                sessions.slice(0, 3).map((sess) => (
                  <div key={sess.id} className="flex items-start gap-3 text-xs">
                    <div className="w-6 h-6 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-3 h-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-800 truncate">
                        {sess.subjectName}
                      </p>
                      <p className="text-slate-400 text-[11px]">
                        {sess.durationMinutes} mins focus • {sess.taskTitle || 'Study session'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
