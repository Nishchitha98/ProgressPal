import React, { useState, useEffect } from 'react';
import { StorageService } from './services/storage';
import {
  StudentData,
  NavigationTab,
  Subject,
  Task,
  StudySession,
  StudyPlan,
  StudentProfile,
} from './types';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { DashboardView } from './components/DashboardView';
import { SubjectsView } from './components/SubjectsView';
import { TasksView } from './components/TasksView';
import { StudyTimerView } from './components/StudyTimerView';
import { AnalyticsView } from './components/AnalyticsView';
import { AIAssistantView } from './components/AIAssistantView';
import { SettingsView } from './components/SettingsView';
import { QuickTaskModal } from './components/QuickTaskModal';
import { NaturalLanguageTaskModal } from './components/NaturalLanguageTaskModal';

export default function App() {
  const [studentData, setStudentData] = useState<StudentData>(() =>
    StorageService.getStudentData()
  );
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [isQuickTaskOpen, setIsQuickTaskOpen] = useState(false);
  const [isAiTaskOpen, setIsAiTaskOpen] = useState(false);
  const [timerSelectedSubjectId, setTimerSelectedSubjectId] = useState<string | undefined>(undefined);

  // Subscribe to storage changes
  useEffect(() => {
    const unsubscribe = StorageService.subscribe((newData) => {
      setStudentData({ ...newData });
    });
    return () => unsubscribe();
  }, []);

  // Handlers for Tasks
  const handleAddTask = (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => {
    StorageService.addTask(task);
  };

  const handleUpdateTask = (id: string, updates: Partial<Task>) => {
    StorageService.updateTask(id, updates);
  };

  const handleToggleTask = (id: string) => {
    StorageService.toggleTaskCompletion(id);
  };

  const handleDeleteTask = (id: string) => {
    StorageService.deleteTask(id);
  };

  // Handlers for Subjects
  const handleAddSubject = (
    subject: Omit<Subject, 'id' | 'totalHoursStudied' | 'completedTopics'>
  ) => {
    StorageService.addSubject(subject);
  };

  const handleUpdateSubject = (id: string, updates: Partial<Subject>) => {
    StorageService.updateSubject(id, updates);
  };

  const handleDeleteSubject = (id: string) => {
    StorageService.deleteSubject(id);
  };

  // Handlers for Timer & Sessions
  const handleLogSession = (session: Omit<StudySession, 'id' | 'timestamp'>) => {
    StorageService.addStudySession(session);
  };

  const handleStartSessionForSubject = (subjectId: string) => {
    setTimerSelectedSubjectId(subjectId);
    setActiveTab('timer');
  };

  // Handlers for Study Plan & Chat
  const handleApplyStudyPlan = (plan: StudyPlan) => {
    StorageService.saveStudyPlan(plan);
  };

  const handleTogglePlanItem = (itemId: string) => {
    StorageService.toggleStudyPlanItem(itemId);
  };

  const handleSendMessage = (text: string) => {
    StorageService.addChatMessage({
      sender: 'user',
      text,
    });
  };

  const handleClearChat = () => {
    StorageService.clearChatHistory();
  };

  // Handlers for Settings & Profile
  const handleUpdateProfile = (profileUpdates: Partial<StudentProfile>) => {
    StorageService.updateProfile(profileUpdates);
  };

  const handleExportJSON = () => {
    const jsonStr = StorageService.exportJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `progress-pal-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (jsonStr: string): boolean => {
    return StorageService.importJSON(jsonStr);
  };

  const handleResetData = () => {
    StorageService.resetToDefaults();
  };

  // Compute pending task count for navigation badge
  const pendingTasksCount = studentData.tasks.filter((t) => !t.completed).length;

  return (
    <div className="min-h-screen bg-[#FDF8F9] text-slate-800 flex flex-col font-sans">
      {/* Header */}
      <Header
        profile={studentData.profile}
        analytics={StorageService.getAnalyticsSummary()}
        activeTab={activeTab}
        onOpenQuickTask={() => setIsQuickTaskOpen(true)}
        onOpenAITask={() => setIsAiTaskOpen(true)}
        onOpenAiTask={() => setIsAiTaskOpen(true)}
        onNavigateToTimer={() => setActiveTab('timer')}
        onNavigate={setActiveTab}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Tabs */}
        <Navigation
          activeTab={activeTab === 'ai_coach' ? 'ai' : activeTab}
          onChangeTab={setActiveTab}
          onTabChange={setActiveTab}
          pendingTasksCount={pendingTasksCount}
        />

        {/* View Routing */}
        <div className="transition-all duration-300">
          {activeTab === 'dashboard' && (
            <DashboardView
              profile={studentData.profile}
              subjects={studentData.subjects}
              tasks={studentData.tasks}
              sessions={studentData.sessions}
              analytics={StorageService.getAnalyticsSummary()}
              studentData={studentData}
              currentPlan={studentData.currentStudyPlan}
              onNavigate={setActiveTab}
              onNavigateTab={setActiveTab}
              onToggleTask={handleToggleTask}
              onStartSessionForSubject={handleStartSessionForSubject}
              onApplyStudyPlan={handleApplyStudyPlan}
              onTogglePlanItem={handleTogglePlanItem}
              onOpenQuickTask={() => setIsQuickTaskOpen(true)}
              onOpenAddTask={() => setIsQuickTaskOpen(true)}
              onOpenAiTask={() => setIsAiTaskOpen(true)}
              onOpenAITask={() => setIsAiTaskOpen(true)}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsView
              subjects={studentData.subjects}
              tasks={studentData.tasks}
              sessions={studentData.sessions}
              onAddSubject={handleAddSubject}
              onUpdateSubject={handleUpdateSubject}
              onDeleteSubject={handleDeleteSubject}
              onStartSessionForSubject={handleStartSessionForSubject}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksView
              tasks={studentData.tasks}
              subjects={studentData.subjects}
              studentData={studentData}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeTab === 'timer' && (
            <StudyTimerView
              profile={studentData.profile}
              subjects={studentData.subjects}
              tasks={studentData.tasks}
              sessions={studentData.sessions}
              onLogSession={handleLogSession}
              selectedSubjectId={timerSelectedSubjectId}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              analytics={StorageService.getAnalyticsSummary()}
              subjects={studentData.subjects}
              tasks={studentData.tasks}
              profile={studentData.profile}
              onNavigateToAI={() => setActiveTab('ai')}
            />
          )}

          {(activeTab === 'ai' || activeTab === 'ai_coach') && (
            <AIAssistantView
              studentData={studentData}
              onSendMessage={handleSendMessage}
              onApplyStudyPlan={handleApplyStudyPlan}
              onTogglePlanItem={handleTogglePlanItem}
              onAddTaskFromAI={handleAddTask}
              onStartSessionForSubject={handleStartSessionForSubject}
              onClearChat={handleClearChat}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              profile={studentData.profile}
              onUpdateProfile={handleUpdateProfile}
              onExportJSON={handleExportJSON}
              onImportJSON={handleImportJSON}
              onResetData={handleResetData}
            />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-pink-100 bg-white/70 backdrop-blur-xs py-5 px-4 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-pink-400" />
            <span className="font-semibold text-gray-700">Progress Pal AI</span>
            <span>— Personalized Student Productivity Assistant</span>
          </div>
          <p className="text-gray-400">
            Powered by Google Gemini 3.7 & React • Secure Local Storage
          </p>
        </div>
      </footer>

      {/* Quick Task Creation Modal */}
      <QuickTaskModal
        isOpen={isQuickTaskOpen}
        onClose={() => setIsQuickTaskOpen(false)}
        subjects={studentData.subjects}
        onAddTask={handleAddTask}
      />

      {/* AI Natural Language Task Creation Modal */}
      <NaturalLanguageTaskModal
        isOpen={isAiTaskOpen}
        onClose={() => setIsAiTaskOpen(false)}
        studentData={studentData}
        onAddTask={handleAddTask}
      />
    </div>
  );
}
