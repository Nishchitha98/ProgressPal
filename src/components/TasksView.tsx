import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Sparkles,
  Check,
  Clock,
  Calendar,
  Trash2,
  Edit2,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  X,
  Send,
  Loader2,
} from 'lucide-react';
import { Task, Subject, Priority, StudentData } from '../types';
import { AIClient } from '../services/aiClient';
import confetti from 'canvas-confetti';

interface TasksViewProps {
  tasks: Task[];
  subjects: Subject[];
  studentData: StudentData;
  onAddTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  subjects,
  studentData,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
}) => {
  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority' | 'duration' | 'title'>('dueDate');

  // Manual Task Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Natural language quick input
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiParsing, setIsAiParsing] = useState(false);
  const [aiParseError, setAiParseError] = useState<string | null>(null);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);

  // Manual Form State
  const [formData, setFormData] = useState({
    title: '',
    subjectId: subjects[0]?.id || '',
    priority: 'medium' as Priority,
    dueDate: new Date().toISOString().split('T')[0],
    durationMinutes: 45,
    notes: '',
  });

  const handleOpenAdd = () => {
    setEditingTask(null);
    setFormData({
      title: '',
      subjectId: subjects[0]?.id || '',
      priority: 'medium',
      dueDate: new Date().toISOString().split('T')[0],
      durationMinutes: 45,
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      subjectId: task.subjectId,
      priority: task.priority,
      dueDate: task.dueDate,
      durationMinutes: task.durationMinutes,
      notes: task.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const matchedSubject = subjects.find((s) => s.id === formData.subjectId) || subjects[0];
    const subjectName = matchedSubject ? matchedSubject.name : 'General';

    if (editingTask) {
      onUpdateTask(editingTask.id, {
        title: formData.title.trim(),
        subjectId: formData.subjectId,
        subjectName,
        priority: formData.priority,
        dueDate: formData.dueDate,
        durationMinutes: Number(formData.durationMinutes),
        notes: formData.notes.trim() || undefined,
      });
    } else {
      onAddTask({
        title: formData.title.trim(),
        subjectId: formData.subjectId,
        subjectName,
        priority: formData.priority,
        dueDate: formData.dueDate,
        durationMinutes: Number(formData.durationMinutes),
        notes: formData.notes.trim() || undefined,
      });
    }

    setIsModalOpen(false);
  };

  // AI Task Creation
  const handleAiTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || isAiParsing) return;

    setIsAiParsing(true);
    setAiParseError(null);
    setAiSuccessMessage(null);

    try {
      const result = await AIClient.parseTask(aiPrompt.trim(), studentData);
      if (result.success && result.parsedTask) {
        const { title, subject, priority, duration, dueDate, notes } = result.parsedTask;

        // Find or match subject
        const foundSub = subjects.find(
          (s) =>
            s.name.toLowerCase() === subject.toLowerCase() ||
            (s.code && s.code.toLowerCase() === subject.toLowerCase())
        ) || subjects[0];

        const newTask = {
          title: title || aiPrompt.trim(),
          subjectId: foundSub ? foundSub.id : subjects[0]?.id || 'sub-1',
          subjectName: foundSub ? foundSub.name : subject || 'General',
          priority: (priority as Priority) || 'medium',
          dueDate: dueDate || new Date().toISOString().split('T')[0],
          durationMinutes: Number(duration) || 45,
          notes: notes || undefined,
        };

        onAddTask(newTask);
        setAiPrompt('');
        setAiSuccessMessage(`✨ Task "${newTask.title}" added to ${newTask.subjectName}!`);
        confetti({
          particleCount: 30,
          spread: 50,
          origin: { y: 0.7 },
          colors: ['#ec4899', '#f43f5e', '#fb7185'],
        });
        setTimeout(() => setAiSuccessMessage(null), 4000);
      } else {
        setAiParseError(result.error || 'Failed to extract task details. Try phrasing it clearly.');
      }
    } catch (err: any) {
      setAiParseError('Error creating task with AI.');
    } finally {
      setIsAiParsing(false);
    }
  };

  const handleToggle = (taskId: string) => {
    onToggleTask(taskId);
    confetti({
      particleCount: 35,
      spread: 60,
      origin: { y: 0.8 },
      colors: ['#ec4899', '#f43f5e', '#a855f7'],
    });
  };

  // Filter & Sort Logic
  const filteredTasks = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];

    return tasks
      .filter((task) => {
        // Search
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesTitle = task.title.toLowerCase().includes(q);
          const matchesSubject = task.subjectName.toLowerCase().includes(q);
          if (!matchesTitle && !matchesSubject) return false;
        }

        // Status filter
        if (statusFilter === 'pending' && task.completed) return false;
        if (statusFilter === 'completed' && !task.completed) return false;

        // Subject filter
        if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false;

        // Priority filter
        if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'dueDate') {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (sortBy === 'priority') {
          const order: Record<string, number> = { high: 1, medium: 2, low: 3 };
          return (order[a.priority] || 4) - (order[b.priority] || 4);
        }
        if (sortBy === 'duration') {
          return b.durationMinutes - a.durationMinutes;
        }
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title);
        }
        return 0;
      });
  }, [tasks, searchQuery, statusFilter, subjectFilter, priorityFilter, sortBy]);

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

  const getDueDateStatus = (dueDate: string, completed: boolean) => {
    if (completed) return null;
    const today = new Date().toISOString().split('T')[0];
    if (dueDate < today) {
      return <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">Overdue</span>;
    }
    if (dueDate === today) {
      return <span className="text-[10px] font-bold text-pink-600 bg-pink-50 px-2 py-0.5 rounded-full border border-pink-200">Today</span>;
    }
    return <span className="text-[10px] text-gray-500 font-medium">{dueDate}</span>;
  };

  return (
    <div id="tasks-view" className="space-y-6">
      {/* AI Natural Language Task Creation Bar */}
      <div className="bg-pink-50/70 border border-pink-200 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-xl bg-pink-500 text-white flex items-center justify-center shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">
              AI Natural Language Task Creation
            </h3>
            <p className="text-xs text-slate-500">
              Type or dictate what you need to study and Gemini will auto-assign the subject, priority, duration, and deadline.
            </p>
          </div>
        </div>

        <form onSubmit={handleAiTaskSubmit} className="mt-3 relative">
          <div className="flex items-center gap-2">
            <input
              id="ai-task-input"
              type="text"
              placeholder='e.g. "Add a high priority DBMS task to study normalization tomorrow for 1 hour"'
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              disabled={isAiParsing}
              className="flex-1 px-4 py-3 bg-white rounded-xl border border-pink-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 text-slate-800 placeholder-slate-400"
            />
            <button
              id="ai-task-submit-btn"
              type="submit"
              disabled={!aiPrompt.trim() || isAiParsing}
              className="bg-pink-500 hover:bg-pink-600 text-white px-5 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm shadow-pink-200 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isAiParsing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Parsing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Create Task</span>
                </>
              )}
            </button>
          </div>

          {/* Quick example prompt chips */}
          <div className="flex items-center gap-2 mt-2.5 overflow-x-auto no-scrollbar py-1">
            <span className="text-[11px] font-semibold text-slate-400 shrink-0">Try:</span>
            <button
              type="button"
              onClick={() => setAiPrompt('Add a high priority DBMS task to study normalization tomorrow for 1 hour')}
              className="text-[11px] bg-white hover:bg-pink-100/60 text-slate-600 px-2.5 py-1 rounded-full border border-pink-200 shrink-0 transition-colors"
            >
              "Study DBMS normalization tomorrow (1h)"
            </button>
            <button
              type="button"
              onClick={() => setAiPrompt('Practice Dijkstra algorithm in Python for 45 minutes today')}
              className="text-[11px] bg-white hover:bg-pink-100/60 text-slate-600 px-2.5 py-1 rounded-full border border-pink-200 shrink-0 transition-colors"
            >
              "Practice Dijkstra in Python (45m)"
            </button>
            <button
              type="button"
              onClick={() => setAiPrompt('Review Operating Systems deadlocks for 50 mins')}
              className="text-[11px] bg-white hover:bg-pink-100/60 text-slate-600 px-2.5 py-1 rounded-full border border-pink-200 shrink-0 transition-colors"
            >
              "Review OS deadlocks (50m)"
            </button>
          </div>

          {aiSuccessMessage && (
            <div className="mt-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>{aiSuccessMessage}</span>
            </div>
          )}

          {aiParseError && (
            <div className="mt-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-xl flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-500" />
              <span>{aiParseError}</span>
            </div>
          )}
        </form>
      </div>

      {/* Main Task List Controls */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-sm space-y-4">
        {/* Top bar with Counts & Manual Add */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Study Tasks</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {tasks.filter((t) => !t.completed).length} pending • {tasks.filter((t) => t.completed).length} completed
            </p>
          </div>

          <button
            id="tasks-manual-add-btn"
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-sm shadow-pink-200 transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Manual Add Task</span>
          </button>
        </div>

        {/* Search, Filter & Sort Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-pink-50">
          {/* Search */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search tasks or subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 rounded-xl border border-pink-100 text-xs focus:outline-none focus:ring-2 focus:ring-pink-400 focus:bg-white text-slate-800 placeholder-slate-400"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e: any) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 rounded-xl border border-pink-100 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Only</option>
            <option value="completed">Completed Only</option>
          </select>

          {/* Subject Filter */}
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 rounded-xl border border-pink-100 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400 truncate"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e: any) => setSortBy(e.target.value)}
            className="px-3 py-2 bg-slate-50 rounded-xl border border-pink-100 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-pink-400"
          >
            <option value="dueDate">Sort by Due Date</option>
            <option value="priority">Sort by Priority</option>
            <option value="duration">Sort by Duration</option>
            <option value="title">Sort by Title</option>
          </select>
        </div>

        {/* Task Items List */}
        <div className="space-y-2.5 pt-2">
          {filteredTasks.length === 0 ? (
            <div className="text-center py-12 text-gray-400 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-pink-300 mx-auto" />
              <p className="text-sm font-medium">No tasks found matching your filters.</p>
              <button
                onClick={handleOpenAdd}
                className="text-xs text-pink-600 font-bold hover:underline"
              >
                + Add a new task
              </button>
            </div>
          ) : (
            filteredTasks.map((task) => {
              const subject = subjects.find((s) => s.id === task.subjectId);

              return (
                <div
                  key={task.id}
                  className={`group p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    task.completed
                      ? 'bg-gray-50/70 border-gray-200 text-gray-400'
                      : 'bg-white border-pink-100 hover:border-pink-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggle(task.id)}
                      className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all shrink-0 mt-0.5 cursor-pointer ${
                        task.completed
                          ? 'bg-pink-500 border-pink-500 text-white shadow-xs'
                          : 'border-gray-300 group-hover:border-pink-500 bg-white'
                      }`}
                    >
                      {task.completed && <Check className="w-4 h-4" />}
                    </button>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: subject ? `${subject.color}15` : '#fce7f3',
                            color: subject ? subject.color : '#db2777',
                          }}
                        >
                          {task.subjectName}
                        </span>

                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${getPriorityBadge(
                            task.priority
                          )}`}
                        >
                          {task.priority.toUpperCase()}
                        </span>

                        {getDueDateStatus(task.dueDate, task.completed)}
                      </div>

                      <h4
                        className={`text-sm font-semibold leading-snug ${
                          task.completed ? 'line-through text-gray-400' : 'text-gray-900'
                        }`}
                      >
                        {task.title}
                      </h4>

                      {task.notes && (
                        <p className="text-xs text-gray-500 line-clamp-1">{task.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                      <Clock className="w-3.5 h-3.5 text-pink-500" />
                      <span>{task.durationMinutes} min</span>
                    </div>

                    <div className="flex items-center gap-1 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleOpenEdit(task)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-pink-600 hover:bg-pink-50 transition-colors"
                        title="Edit Task"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Manual Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-pink-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900">
                {editingTask ? 'Edit Task' : 'Add Study Task'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Solve 3 dynamic programming problems"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Subject *
                  </label>
                  <select
                    value={formData.subjectId}
                    onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-pink-400"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e: any) => setFormData({ ...formData, priority: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-pink-400"
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-xs focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Est. Duration (Mins)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="360"
                    step="5"
                    value={formData.durationMinutes}
                    onChange={(e) =>
                      setFormData({ ...formData, durationMinutes: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-xs focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Notes / Problem Links (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Key references, LeetCode question numbers, chapters..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-pink-200 text-xs focus:outline-none focus:ring-2 focus:ring-pink-400 resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-xs font-bold shadow-sm shadow-pink-200 hover:from-pink-600 hover:to-rose-500 transition-all cursor-pointer"
                >
                  {editingTask ? 'Save Changes' : 'Add Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
