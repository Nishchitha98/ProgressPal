export type Priority = 'high' | 'medium' | 'low';

export type NavigationTab =
  | 'dashboard'
  | 'subjects'
  | 'tasks'
  | 'timer'
  | 'analytics'
  | 'ai'
  | 'ai_coach'
  | 'settings';

export interface Subject {
  id: string;
  name: string;
  code?: string;
  color: string;
  iconName: string;
  targetHoursWeekly: number;
  totalHoursStudied: number;
  totalTopics: number;
  completedTopics: number;
  description?: string;
  lastStudiedAt?: string;
}

export interface Task {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  durationMinutes: number;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface StudySession {
  id: string;
  subjectId: string;
  subjectName: string;
  durationMinutes: number;
  timestamp: string; // ISO string
  type: 'pomodoro' | 'short_break' | 'long_break' | 'custom';
  taskTitle?: string;
  notes?: string;
}

export interface StudentProfile {
  name: string;
  major?: string;
  avatarSeed: string;
  dailyGoalMinutes: number;
  weeklyGoalMinutes: number;
  pomodoroFocusMinutes: number;
  pomodoroShortBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  soundEnabled: boolean;
  autoStartBreaks: boolean;
}

export interface StudyPlanItem {
  id: string;
  subject: string;
  topic: string;
  durationMinutes: number;
  priority: Priority;
  reasoning: string;
  completed?: boolean;
}

export interface StudyPlan {
  id: string;
  date: string;
  generatedAt: string;
  summary: string;
  dailyFocusSubject: string;
  items: StudyPlanItem[];
  totalEstimatedMinutes: number;
  aiTips: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  studyPlan?: StudyPlan;
  suggestedTasks?: Partial<Task>[];
}

export interface ParsedTaskResult {
  title: string;
  subject: string;
  priority: Priority;
  duration: number;
  dueDate: string;
  notes?: string;
}

export interface StudentData {
  profile: StudentProfile;
  subjects: Subject[];
  tasks: Task[];
  sessions: StudySession[];
  currentStudyPlan?: StudyPlan;
  chatHistory: ChatMessage[];
}

export interface AnalyticsSummary {
  todayHours: number;
  todayMinutes: number;
  weeklyHours: number;
  weeklyGoalHours: number;
  weeklyGoalProgressPercent: number;
  dailyGoalMinutes: number;
  dailyGoalProgressPercent: number;
  tasksCompletedToday: number;
  totalPendingTasks: number;
  currentStreak: number;
  longestStreak: number;
  bestStudyDay: { day: string; hours: number };
  mostStudiedSubject: { name: string; hours: number };
  weeklyActivity: { day: string; date: string; hours: number; sessionsCount: number }[];
  subjectProgress: {
    id: string;
    name: string;
    color: string;
    hours: number;
    tasksTotal: number;
    tasksDone: number;
    completionPercent: number;
  }[];
}
