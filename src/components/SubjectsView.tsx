import React, { useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Clock,
  BookOpen,
  Target,
  CheckCircle2,
  ListTodo,
  Play,
  X,
  Code2,
  Sparkles,
} from 'lucide-react';
import { Subject, Task, StudySession } from '../types';

interface SubjectsViewProps {
  subjects: Subject[];
  tasks: Task[];
  sessions: StudySession[];
  onAddSubject: (subject: Omit<Subject, 'id' | 'totalHoursStudied' | 'completedTopics'>) => void;
  onUpdateSubject: (id: string, updates: Partial<Subject>) => void;
  onDeleteSubject: (id: string) => void;
  onStartSessionForSubject: (subjectId: string) => void;
}

const PRESET_COLORS = [
  '#ec4899', // pink-500
  '#f43f5e', // rose-500
  '#db2777', // pink-600
  '#fb7185', // rose-400
  '#e11d48', // rose-600
  '#fda4af', // rose-300
  '#c026d3', // fuchsia-600
  '#a855f7', // purple-500
];

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  tasks,
  sessions,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onStartSessionForSubject,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [selectedSubjectDetail, setSelectedSubjectDetail] = useState<Subject | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    color: PRESET_COLORS[0],
    targetHoursWeekly: 5,
    totalTopics: 12,
    completedTopics: 0,
    description: '',
  });

  const handleOpenAdd = () => {
    setEditingSubject(null);
    setFormData({
      name: '',
      code: '',
      color: PRESET_COLORS[0],
      targetHoursWeekly: 5,
      totalTopics: 12,
      completedTopics: 0,
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (subject: Subject, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSubject(subject);
    setFormData({
      name: subject.name,
      code: subject.code || '',
      color: subject.color,
      targetHoursWeekly: subject.targetHoursWeekly,
      totalTopics: subject.totalTopics,
      completedTopics: subject.completedTopics,
      description: subject.description || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingSubject) {
      onUpdateSubject(editingSubject.id, {
        name: formData.name.trim(),
        code: formData.code.trim() || undefined,
        color: formData.color,
        targetHoursWeekly: Number(formData.targetHoursWeekly),
        totalTopics: Number(formData.totalTopics),
        completedTopics: Number(formData.completedTopics),
        description: formData.description.trim() || undefined,
      });
    } else {
      onAddSubject({
        name: formData.name.trim(),
        code: formData.code.trim() || undefined,
        color: formData.color,
        iconName: 'BookOpen',
        targetHoursWeekly: Number(formData.targetHoursWeekly),
        totalTopics: Number(formData.totalTopics),
        description: formData.description.trim() || undefined,
      });
    }

    setIsModalOpen(false);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this subject and its associated tasks?')) {
      onDeleteSubject(id);
      if (selectedSubjectDetail?.id === id) {
        setSelectedSubjectDetail(null);
      }
    }
  };

  return (
    <div id="subjects-view" className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-xs">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Enrolled Subjects</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage your courses, target study hours, topic coverage, and curriculum.
          </p>
        </div>

        <button
          id="subjects-add-btn"
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white px-4 py-2.5 rounded-2xl font-semibold text-sm shadow-sm shadow-pink-200 transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Subject</span>
        </button>
      </div>

      {/* Subject Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {subjects.map((subject) => {
          const subjectTasks = tasks.filter((t) => t.subjectId === subject.id);
          const doneTasks = subjectTasks.filter((t) => t.completed).length;
          const completionPercent =
            subject.totalTopics > 0
              ? Math.round((subject.completedTopics / subject.totalTopics) * 100)
              : 0;

          return (
            <div
              key={subject.id}
              onClick={() => setSelectedSubjectDetail(subject)}
              className="bg-white rounded-3xl p-5 sm:p-6 border border-pink-100/80 hover:border-pink-300 shadow-xs hover:shadow-md hover:shadow-pink-100/50 transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden"
            >
              {/* Colored top accent stripe */}
              <div
                className="absolute top-0 left-0 right-0 h-1.5"
                style={{ backgroundColor: subject.color }}
              />

              <div>
                {/* Header with Title & Action buttons */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-xs font-bold text-sm"
                      style={{ backgroundColor: subject.color }}
                    >
                      {subject.code || subject.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-base group-hover:text-pink-600 transition-colors">
                        {subject.name}
                      </h3>
                      {subject.code && (
                        <span className="text-[11px] font-semibold text-gray-400">
                          {subject.code}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => handleOpenEdit(subject, e)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-pink-600 hover:bg-pink-50 transition-colors"
                      title="Edit Subject"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(subject.id, e)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete Subject"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Description */}
                {subject.description && (
                  <p className="text-xs text-gray-500 mt-3 line-clamp-2 leading-relaxed">
                    {subject.description}
                  </p>
                )}

                {/* Topic Progress Bar */}
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-gray-500 font-medium">Curriculum Progress</span>
                    <span className="font-bold text-gray-800">
                      {subject.completedTopics} / {subject.totalTopics} topics ({completionPercent}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${completionPercent}%`,
                        backgroundColor: subject.color,
                      }}
                    />
                  </div>
                </div>

                {/* Metrics Pill Grid */}
                <div className="grid grid-cols-2 gap-2 mt-4">
                  <div className="bg-pink-50/50 rounded-2xl p-2.5 border border-pink-100 flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-gray-900">
                        {subject.totalHoursStudied}h
                      </div>
                      <div className="text-[10px] text-gray-500">Studied Total</div>
                    </div>
                  </div>

                  <div className="bg-pink-50/50 rounded-2xl p-2.5 border border-pink-100 flex items-center gap-2">
                    <ListTodo className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-gray-900">
                        {doneTasks}/{subjectTasks.length}
                      </div>
                      <div className="text-[10px] text-gray-500">Tasks Done</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] text-gray-400 font-medium">
                  Target: {subject.targetHoursWeekly}h / week
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartSessionForSubject(subject.id);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-600 hover:text-pink-700 bg-pink-50 hover:bg-pink-100 px-3 py-1.5 rounded-xl transition-all"
                >
                  <Play className="w-3 h-3 fill-pink-600" />
                  <span>Start Focus</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subject Detail Drawer / Modal */}
      {selectedSubjectDetail && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl border border-pink-100 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-base shadow-sm"
                  style={{ backgroundColor: selectedSubjectDetail.color }}
                >
                  {selectedSubjectDetail.code || selectedSubjectDetail.name.substring(0, 2)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {selectedSubjectDetail.name}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {selectedSubjectDetail.totalHoursStudied} hours studied • {selectedSubjectDetail.completedTopics}/{selectedSubjectDetail.totalTopics} topics
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedSubjectDetail(null)}
                className="p-1 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedSubjectDetail.description && (
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Course Syllabus & Topics
                </h4>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed bg-pink-50/40 p-3 rounded-xl border border-pink-100">
                  {selectedSubjectDetail.description}
                </p>
              </div>
            )}

            {/* Subject Tasks */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Associated Study Tasks
                </h4>
                <span className="text-xs font-semibold text-pink-600">
                  {tasks.filter((t) => t.subjectId === selectedSubjectDetail.id).length} tasks
                </span>
              </div>

              <div className="space-y-2">
                {tasks.filter((t) => t.subjectId === selectedSubjectDetail.id).length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4 bg-gray-50 rounded-xl">
                    No active tasks for this subject yet.
                  </p>
                ) : (
                  tasks
                    .filter((t) => t.subjectId === selectedSubjectDetail.id)
                    .map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-gray-100 bg-gray-50/50 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              task.completed ? 'bg-emerald-400' : 'bg-pink-400'
                            }`}
                          />
                          <span className={task.completed ? 'line-through text-gray-400' : 'text-gray-700 font-medium'}>
                            {task.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-gray-400 font-medium">
                          {task.durationMinutes}m
                        </span>
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => {
                  onStartSessionForSubject(selectedSubjectDetail.id);
                  setSelectedSubjectDetail(null);
                }}
                className="flex-1 py-2.5 bg-gradient-to-r from-pink-500 to-rose-400 text-white rounded-xl text-xs font-bold shadow-sm shadow-pink-200 flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Start Timer for {selectedSubjectDetail.name}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-pink-100 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-900">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Subject Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Data Structures & Algorithms"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Course Code (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CS201"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Target Hrs / Week
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    value={formData.targetHoursWeekly}
                    onChange={(e) =>
                      setFormData({ ...formData, targetHoursWeekly: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Total Topics
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.totalTopics}
                    onChange={(e) =>
                      setFormData({ ...formData, totalTopics: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Completed Topics
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={formData.totalTopics}
                    value={formData.completedTopics}
                    onChange={(e) =>
                      setFormData({ ...formData, completedTopics: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Card Accent Color
                </label>
                <div className="flex items-center gap-2 mt-1">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFormData({ ...formData, color: c })}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        formData.color === c ? 'scale-110 border-gray-900 shadow-sm' : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Syllabus / Key Topics
                </label>
                <textarea
                  rows={2}
                  placeholder="Key concepts, chapters, or exam focus areas..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  {editingSubject ? 'Save Changes' : 'Create Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
