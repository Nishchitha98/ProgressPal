import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle2,
  Sparkles,
  Clock,
  BookOpen,
  Coffee,
  Brain,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Subject, Task, StudySession, StudentProfile } from '../types';
import confetti from 'canvas-confetti';

interface StudyTimerViewProps {
  profile: StudentProfile;
  subjects: Subject[];
  tasks: Task[];
  sessions: StudySession[];
  onLogSession: (session: Omit<StudySession, 'id' | 'timestamp'>) => void;
  selectedSubjectId?: string;
}

type TimerMode = 'focus' | 'short_break' | 'long_break';

export const StudyTimerView: React.FC<StudyTimerViewProps> = ({
  profile,
  subjects,
  tasks,
  sessions,
  onLogSession,
  selectedSubjectId,
}) => {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [activeSubjectId, setActiveSubjectId] = useState<string>(
    selectedSubjectId || subjects[0]?.id || ''
  );
  const [activeTaskId, setActiveTaskId] = useState<string>('');
  const [sessionNotes, setSessionNotes] = useState<string>('');

  // Durations from profile (in seconds)
  const getDurationForMode = (m: TimerMode): number => {
    switch (m) {
      case 'focus':
        return (profile.pomodoroFocusMinutes || 25) * 60;
      case 'short_break':
        return (profile.pomodoroShortBreakMinutes || 5) * 60;
      case 'long_break':
        return (profile.pomodoroLongBreakMinutes || 15) * 60;
    }
  };

  const [timeLeft, setTimeLeft] = useState<number>(getDurationForMode('focus'));
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedSessionsCount, setCompletedSessionsCount] = useState<number>(0);
  const [soundMuted, setSoundMuted] = useState<boolean>(!profile.soundEnabled);

  const timerRef = useRef<any>(null);

  // Synchronize initial subject if changed from parent
  useEffect(() => {
    if (selectedSubjectId) {
      setActiveSubjectId(selectedSubjectId);
    }
  }, [selectedSubjectId]);

  // Handle timer tick
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleSessionComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, mode, activeSubjectId]);

  // Audio tone play
  const playBeep = () => {
    if (soundMuted) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.5);
    } catch (e) {
      console.log('Audio autoplay prevented or unavailable');
    }
  };

  const handleSessionComplete = () => {
    setIsRunning(false);
    playBeep();

    if (mode === 'focus') {
      const sub = subjects.find((s) => s.id === activeSubjectId) || subjects[0];
      const selectedTask = tasks.find((t) => t.id === activeTaskId);
      const durationMins = profile.pomodoroFocusMinutes || 25;

      onLogSession({
        subjectId: sub ? sub.id : 'sub-1',
        subjectName: sub ? sub.name : 'General',
        durationMinutes: durationMins,
        type: 'pomodoro',
        taskTitle: selectedTask ? selectedTask.title : undefined,
        notes: sessionNotes.trim() || undefined,
      });

      setCompletedSessionsCount((c) => c + 1);

      confetti({
        particleCount: 70,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#ec4899', '#f43f5e', '#fb7185', '#fbbf24', '#a855f7'],
      });

      // Switch to short break or long break (every 4 sessions)
      const nextMode = (completedSessionsCount + 1) % 4 === 0 ? 'long_break' : 'short_break';
      setMode(nextMode);
      setTimeLeft(getDurationForMode(nextMode));
    } else {
      // Break completed -> switch back to focus
      setMode('focus');
      setTimeLeft(getDurationForMode('focus'));
    }
  };

  const handleSwitchMode = (newMode: TimerMode) => {
    setIsRunning(false);
    setMode(newMode);
    setTimeLeft(getDurationForMode(newMode));
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(getDurationForMode(mode));
  };

  const handleSkip = () => {
    setIsRunning(false);
    if (mode === 'focus') {
      handleSwitchMode('short_break');
    } else {
      handleSwitchMode('focus');
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const totalDuration = getDurationForMode(mode);
  const progressPercent = Math.min(100, Math.max(0, ((totalDuration - timeLeft) / totalDuration) * 100));

  // Circular progress dimensions
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  const todaySessions = sessions.filter((s) => {
    const today = new Date().toISOString().split('T')[0];
    return s.timestamp.startsWith(today);
  });

  return (
    <div id="study-timer-view" className="space-y-6 max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-sm">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Pomodoro Study Timer</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Boost deep focus with structured study intervals and custom subjects.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundMuted(!soundMuted)}
            className="p-2.5 rounded-xl border border-pink-200 text-slate-600 hover:text-pink-600 hover:bg-pink-50 transition-colors cursor-pointer"
            title={soundMuted ? 'Unmute timer chimes' : 'Mute timer chimes'}
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-pink-600" />}
          </button>
        </div>
      </div>

      {/* Main Timer Container */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-sm flex flex-col items-center">
        {/* Mode Selector Pill */}
        <div className="flex items-center gap-1.5 p-1.5 bg-pink-50/70 rounded-2xl border border-pink-100 max-w-md w-full justify-between">
          <button
            id="timer-mode-focus"
            onClick={() => handleSwitchMode('focus')}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'focus'
                ? 'bg-pink-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Brain className="w-4 h-4" />
            <span>Focus ({profile.pomodoroFocusMinutes || 25}m)</span>
          </button>

          <button
            id="timer-mode-short-break"
            onClick={() => handleSwitchMode('short_break')}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'short_break'
                ? 'bg-emerald-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>Break ({profile.pomodoroShortBreakMinutes || 5}m)</span>
          </button>

          <button
            id="timer-mode-long-break"
            onClick={() => handleSwitchMode('long_break')}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'long_break'
                ? 'bg-purple-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Coffee className="w-4 h-4" />
            <span>Long ({profile.pomodoroLongBreakMinutes || 15}m)</span>
          </button>
        </div>

        {/* Circular Progress Display */}
        <div className="relative my-8 flex items-center justify-center">
          <svg className="w-64 h-64 sm:w-72 sm:h-72 transform -rotate-90">
            {/* Background Ring */}
            <circle
              cx="50%"
              cy="50%"
              r={radius}
              stroke="currentColor"
              strokeWidth="12"
              fill="transparent"
              className="text-pink-100"
            />
            {/* Active Progress Ring */}
            <circle
              cx="50%"
              cy="50%"
              r={radius}
              stroke="currentColor"
              strokeWidth="12"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className={`transition-all duration-500 ${
                mode === 'focus'
                  ? 'text-pink-500'
                  : mode === 'short_break'
                  ? 'text-emerald-500'
                  : 'text-purple-500'
              }`}
            />
          </svg>

          {/* Time text centered */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight font-mono">
              {formatTime(timeLeft)}
            </span>
            <span
              className={`text-xs font-bold uppercase tracking-wider mt-1 px-3 py-0.5 rounded-full border ${
                mode === 'focus'
                  ? 'bg-pink-50 text-pink-700 border-pink-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {mode === 'focus' ? 'Deep Work Session' : 'Rest & Recharge'}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-4 mt-2">
          <button
            id="timer-reset-btn"
            onClick={handleReset}
            className="p-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            title="Reset Timer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            id="timer-toggle-btn"
            onClick={() => setIsRunning(!isRunning)}
            className={`px-8 py-4 rounded-2xl font-black text-base transition-all shadow-md hover:scale-105 active:scale-95 flex items-center gap-2.5 cursor-pointer ${
              isRunning
                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-200'
                : 'bg-pink-500 hover:bg-pink-600 text-white shadow-pink-200'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5 fill-white" />
                <span>Pause Timer</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-white" />
                <span>Start Focus</span>
              </>
            )}
          </button>

          <button
            id="timer-skip-btn"
            onClick={handleSkip}
            className="p-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            title="Skip Session"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        {/* Subject & Task Assignment */}
        {mode === 'focus' && (
          <div className="w-full max-w-lg mt-8 pt-6 border-t border-pink-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Study Subject
              </label>
              <select
                id="timer-subject-select"
                value={activeSubjectId}
                onChange={(e) => setActiveSubjectId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-pink-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Attach Task (Optional)
              </label>
              <select
                id="timer-task-select"
                value={activeTaskId}
                onChange={(e) => setActiveTaskId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-pink-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-400 truncate"
              >
                <option value="">No specific task</option>
                {tasks
                  .filter((t) => !t.completed)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Today's Completed Sessions Log */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-pink-50">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-900 text-base">Today's Completed Sessions</h3>
            <span className="bg-pink-100 text-pink-700 text-xs px-2.5 py-0.5 rounded-full font-bold">
              {todaySessions.length} sessions
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Total:{' '}
            {Math.round((todaySessions.reduce((a, b) => a + b.durationMinutes, 0) / 60) * 10) / 10} hrs
          </span>
        </div>

        <div className="mt-4 space-y-2">
          {todaySessions.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No sessions completed today yet. Start a focus session above to record your progress!
            </p>
          ) : (
            todaySessions.map((session) => (
              <div
                key={session.id}
                className="p-3 rounded-2xl bg-pink-50/40 border border-pink-100 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-xl bg-pink-500 text-white flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{session.subjectName}</h4>
                    <p className="text-[11px] text-slate-500">
                      {session.taskTitle || 'General Pomodoro Session'} • {session.durationMinutes} mins
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  {new Date(session.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
