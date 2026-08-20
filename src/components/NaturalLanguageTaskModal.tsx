import React, { useState } from 'react';
import { X, Sparkles, Loader2, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import { StudentData, Priority, Task } from '../types';
import { AIClient } from '../services/aiClient';
import confetti from 'canvas-confetti';

interface NaturalLanguageTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentData: StudentData;
  onAddTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
}

export const NaturalLanguageTaskModal: React.FC<NaturalLanguageTaskModalProps> = ({
  isOpen,
  onClose,
  studentData,
  onAddTask,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setErrorMsg(null);
    setParsedResult(null);

    try {
      const result = await AIClient.parseTask(prompt.trim(), studentData);
      if (result.success && result.parsedTask) {
        setParsedResult(result.parsedTask);
      } else {
        setErrorMsg(result.error || 'Could not parse task details.');
      }
    } catch (err: any) {
      setErrorMsg('Failed to connect to AI task parser.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmAdd = () => {
    if (!parsedResult) return;

    const matchedSubject =
      studentData.subjects.find(
        (s) =>
          s.name.toLowerCase() === parsedResult.subject.toLowerCase() ||
          (s.code && s.code.toLowerCase() === parsedResult.subject.toLowerCase())
      ) || studentData.subjects[0];

    onAddTask({
      title: parsedResult.title || prompt.trim(),
      subjectId: matchedSubject ? matchedSubject.id : studentData.subjects[0]?.id || 'sub-1',
      subjectName: matchedSubject ? matchedSubject.name : parsedResult.subject || 'General',
      priority: (parsedResult.priority as Priority) || 'medium',
      dueDate: parsedResult.dueDate || new Date().toISOString().split('T')[0],
      durationMinutes: Number(parsedResult.duration) || 45,
      notes: parsedResult.notes || undefined,
    });

    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#ec4899', '#f43f5e', '#fb7185'],
    });

    setPrompt('');
    setParsedResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-pink-100 space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-pink-500 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">AI Task Creation</h3>
              <p className="text-[11px] text-gray-400">Powered by Gemini natural language parsing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleParse} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Describe your study task:
            </label>
            <textarea
              rows={3}
              placeholder='e.g. "Add a high priority DBMS task to study normalization tomorrow for 1 hour"'
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isLoading}
              className="w-full p-3.5 bg-gray-50 rounded-2xl border border-pink-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 focus:bg-white resize-none"
              autoFocus
            />
          </div>

          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setPrompt('Study Python OOP inheritance tomorrow for 45 minutes')}
                className="text-[10px] bg-pink-50 text-pink-700 px-2 py-1 rounded-full border border-pink-200 hover:bg-pink-100 shrink-0"
              >
                "Python OOP (45m)"
              </button>
              <button
                type="button"
                onClick={() => setPrompt('Review Computer Networks TCP/IP handshake high priority')}
                className="text-[10px] bg-pink-50 text-pink-700 px-2 py-1 rounded-full border border-pink-200 hover:bg-pink-100 shrink-0"
              >
                "Networks TCP/IP (High)"
              </button>
            </div>

            <button
              type="submit"
              disabled={!prompt.trim() || isLoading}
              className="bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow-sm shadow-pink-200 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Extracting...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Parse Task</span>
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="p-3 bg-rose-50 rounded-xl text-xs font-semibold text-rose-700 border border-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {parsedResult && (
          <div className="bg-pink-50/70 rounded-2xl p-4 border border-pink-200 space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-gray-700 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Parsed Information
              </span>
              <span className="text-[10px] font-bold text-pink-700 uppercase bg-white px-2 py-0.5 rounded-md border border-pink-200">
                {parsedResult.priority} priority
              </span>
            </div>

            <div className="bg-white p-3 rounded-xl border border-pink-100 space-y-1">
              <div className="text-xs font-bold text-gray-900">{parsedResult.title}</div>
              <div className="text-[11px] text-gray-500 flex items-center gap-2">
                <span className="text-pink-600 font-semibold">{parsedResult.subject}</span>
                <span>•</span>
                <span>{parsedResult.duration} mins</span>
                <span>•</span>
                <span>Due: {parsedResult.dueDate}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setParsedResult(null)}
                className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-white"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={handleConfirmAdd}
                className="px-4 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow-xs flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save to Tasks</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
