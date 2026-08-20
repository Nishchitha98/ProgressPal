import React, { useState } from 'react';
import {
  Save,
  Download,
  Upload,
  RotateCcw,
  User,
  Clock,
  Target,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { StudentProfile, StudentData } from '../types';

interface SettingsViewProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: Partial<StudentProfile>) => void;
  onExportJSON: () => void;
  onImportJSON: (jsonStr: string) => boolean;
  onResetData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onUpdateProfile,
  onExportJSON,
  onImportJSON,
  onResetData,
}) => {
  const [formData, setFormData] = useState({
    name: profile.name,
    dailyGoalHours: profile.dailyGoalMinutes / 60,
    weeklyGoalHours: profile.weeklyGoalMinutes / 60,
    pomodoroFocusMinutes: profile.pomodoroFocusMinutes || 25,
    pomodoroShortBreakMinutes: profile.pomodoroShortBreakMinutes || 5,
    pomodoroLongBreakMinutes: profile.pomodoroLongBreakMinutes || 15,
    soundEnabled: profile.soundEnabled !== false,
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name: formData.name.trim() || 'Student',
      dailyGoalMinutes: Math.round(Number(formData.dailyGoalHours) * 60),
      weeklyGoalMinutes: Math.round(Number(formData.weeklyGoalHours) * 60),
      pomodoroFocusMinutes: Number(formData.pomodoroFocusMinutes),
      pomodoroShortBreakMinutes: Number(formData.pomodoroShortBreakMinutes),
      pomodoroLongBreakMinutes: Number(formData.pomodoroLongBreakMinutes),
      soundEnabled: formData.soundEnabled,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = onImportJSON(content);
        if (success) {
          setImportStatus('Data successfully imported and synchronized!');
        } else {
          setImportStatus('Error: Invalid Progress Pal AI backup file format.');
        }
      }
    };
    reader.readAsText(file);
  };

  const handleDirectImport = () => {
    if (!importText.trim()) return;
    const success = onImportJSON(importText.trim());
    if (success) {
      setImportStatus('Data successfully imported and synchronized!');
      setImportText('');
    } else {
      setImportStatus('Error: Invalid JSON data.');
    }
  };

  const handleResetConfirm = () => {
    if (
      confirm(
        'Are you sure you want to reset all data back to the demo starter subjects and tasks?'
      )
    ) {
      onResetData();
      alert('Application data reset to clean initial state.');
    }
  };

  return (
    <div id="settings-view" className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-sm">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Application Settings</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Customize your study targets, Pomodoro timer preferences, and backup data.
        </p>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-sm space-y-6">
        <h3 className="text-base font-bold text-slate-900 border-b border-pink-50 pb-3 flex items-center gap-2">
          <User className="w-4 h-4 text-pink-500" />
          <span>Student Profile & Targets</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Student Full Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Daily Study Goal (Hours)
            </label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="16"
              value={formData.dailyGoalHours}
              onChange={(e) => setFormData({ ...formData, dailyGoalHours: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Weekly Study Target (Hours)
            </label>
            <input
              type="number"
              step="1"
              min="1"
              max="80"
              value={formData.weeklyGoalHours}
              onChange={(e) =>
                setFormData({ ...formData, weeklyGoalHours: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div className="flex items-center gap-2 pt-6">
            <input
              id="sound-checkbox"
              type="checkbox"
              checked={formData.soundEnabled}
              onChange={(e) => setFormData({ ...formData, soundEnabled: e.target.checked })}
              className="w-4 h-4 text-pink-500 rounded border-pink-300 focus:ring-pink-400"
            />
            <label htmlFor="sound-checkbox" className="text-xs font-bold text-slate-700 cursor-pointer">
              Enable Pomodoro Audio Chimes
            </label>
          </div>
        </div>

        <h3 className="text-base font-bold text-slate-900 border-b border-pink-50 pb-3 pt-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-pink-500" />
          <span>Pomodoro Timer Intervals</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Focus Session (Minutes)
            </label>
            <input
              type="number"
              min="5"
              max="90"
              value={formData.pomodoroFocusMinutes}
              onChange={(e) =>
                setFormData({ ...formData, pomodoroFocusMinutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Short Break (Minutes)
            </label>
            <input
              type="number"
              min="1"
              max="30"
              value={formData.pomodoroShortBreakMinutes}
              onChange={(e) =>
                setFormData({ ...formData, pomodoroShortBreakMinutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Long Break (Minutes)
            </label>
            <input
              type="number"
              min="5"
              max="60"
              value={formData.pomodoroLongBreakMinutes}
              onChange={(e) =>
                setFormData({ ...formData, pomodoroLongBreakMinutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-pink-50">
          {savedSuccess ? (
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl">
              <CheckCircle2 className="w-4 h-4" />
              <span>Preferences Saved Successfully!</span>
            </div>
          ) : (
            <div />
          )}

          <button
            type="submit"
            className="bg-pink-500 hover:bg-pink-600 text-white px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-pink-200 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>

      {/* Data Export & Backup Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-sm space-y-6">
        <h3 className="text-base font-bold text-slate-900 border-b border-pink-50 pb-3 flex items-center gap-2">
          <Download className="w-4 h-4 text-pink-500" />
          <span>Data Storage & Local Backup</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Export */}
          <div className="p-4 rounded-2xl bg-pink-50/40 border border-pink-100 flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Export All Student Data</h4>
              <p className="text-xs text-slate-500 mt-1">
                Download a complete JSON snapshot of your subjects, tasks, and study sessions.
              </p>
            </div>
            <button
              onClick={onExportJSON}
              className="mt-4 w-full py-2.5 px-4 rounded-xl bg-white hover:bg-pink-50 text-pink-600 border border-pink-200 text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download JSON Backup</span>
            </button>
          </div>

          {/* File Upload */}
          <div className="p-4 rounded-2xl bg-pink-50/40 border border-pink-100 flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Import JSON Backup</h4>
              <p className="text-xs text-slate-500 mt-1">
                Restore your previous study data from a JSON file.
              </p>
            </div>
            <label className="mt-4 w-full py-2.5 px-4 rounded-xl bg-white hover:bg-pink-50 text-pink-600 border border-pink-200 text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Select File to Import</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {importStatus && (
          <div className="p-3 bg-pink-50 rounded-xl text-xs font-semibold text-pink-800 border border-pink-200">
            {importStatus}
          </div>
        )}

        {/* Reset Danger Zone */}
        <div className="pt-4 border-t border-pink-50 flex items-center justify-between">
          <div>
            <h4 className="text-xs font-bold text-rose-600">Reset Demo Data</h4>
            <p className="text-[11px] text-slate-400">
              Restore default subjects, sample tasks, and streaks.
            </p>
          </div>
          <button
            onClick={handleResetConfirm}
            className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Demo State</span>
          </button>
        </div>
      </div>
    </div>
  );
};
