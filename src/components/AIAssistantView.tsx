import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  Send,
  Loader2,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Brain,
  Lightbulb,
  Check,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';
import {
  StudentData,
  ChatMessage,
  StudyPlan,
  Priority,
  Task,
} from '../types';
import { AIClient } from '../services/aiClient';
import { StorageService } from '../services/storage';
import confetti from 'canvas-confetti';

interface AIAssistantViewProps {
  studentData: StudentData;
  onSendMessage: (text: string) => void;
  onApplyStudyPlan: (plan: StudyPlan) => void;
  onTogglePlanItem: (id: string) => void;
  onAddTaskFromAI: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  onStartSessionForSubject: (subjectId: string) => void;
  onClearChat: () => void;
}

const SUGGESTED_QUESTIONS = [
  'What should I study today?',
  'Analyze my progress',
  'Create today\'s study plan',
  'Which subject needs attention?',
  'What are my weakest subjects?',
  'How can I improve my study routine?',
  'Help me prepare for my exams',
];

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({
  studentData,
  onSendMessage,
  onApplyStudyPlan,
  onTogglePlanItem,
  onAddTaskFromAI,
  onStartSessionForSubject,
  onClearChat,
}) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'planner' | 'task_creator'>('chat');
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Natural language task parser state
  const [naturalTaskInput, setNaturalTaskInput] = useState('');
  const [isParsingTask, setIsParsingTask] = useState(false);
  const [parsedTaskResult, setParsedTaskResult] = useState<any | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollToBottom();
    }
  }, [studentData.chatHistory, activeTab]);

  // Handle Chat Submit
  const handleChatSubmit = async (e?: React.FormEvent, customMsg?: string) => {
    if (e) e.preventDefault();
    const query = customMsg || inputMessage.trim();
    if (!query || isLoading) return;

    setInputMessage('');
    setErrorMsg(null);
    setIsLoading(true);

    // Add user message to UI state via parent handler
    onSendMessage(query);

    try {
      const currentData = StorageService.getStudentData();
      const result = await AIClient.askCoach(query, currentData, currentData.chatHistory);
      if (result.success && result.response) {
        StorageService.addChatMessage({
          sender: 'ai',
          text: result.response,
        });
      } else {
        const errorText =
          result.error ||
          "I couldn't process that request right now. Based on your active subjects, let's start a 25-minute Pomodoro session on your highest priority task!";
        StorageService.addChatMessage({
          sender: 'ai',
          text: errorText,
        });
        if (result.error) {
          setErrorMsg(result.error);
        }
      }
    } catch (err: any) {
      StorageService.addChatMessage({
        sender: 'ai',
        text: "I'm having a connection issue, but your study progress is saved. Let's do a 25-minute focus session on your top task!",
      });
      setErrorMsg('Failed to connect to AI study coach.');
    } finally {
      setIsLoading(false);
      setTimeout(scrollToBottom, 50);
    }
  };

  // Generate Today's Study Plan
  const handleGeneratePlan = async () => {
    setIsGeneratingPlan(true);
    setErrorMsg(null);

    try {
      const result = await AIClient.generateStudyPlan(studentData);
      if (result.success && result.studyPlan) {
        onApplyStudyPlan(result.studyPlan);
        setActiveTab('planner');
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#ec4899', '#f43f5e', '#fb7185', '#a855f7'],
        });
      } else {
        setErrorMsg(result.error || 'Unable to generate study plan.');
      }
    } catch (err: any) {
      setErrorMsg('Failed to generate AI study plan.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  // Parse Natural Language Task
  const handleParseNaturalTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!naturalTaskInput.trim() || isParsingTask) return;

    setIsParsingTask(true);
    setErrorMsg(null);
    setParsedTaskResult(null);

    try {
      const result = await AIClient.parseTask(naturalTaskInput.trim(), studentData);
      if (result.success && result.parsedTask) {
        setParsedTaskResult(result.parsedTask);
      } else {
        setErrorMsg(result.error || 'Could not parse task.');
      }
    } catch (err: any) {
      setErrorMsg('Failed to parse natural language task.');
    } finally {
      setIsParsingTask(false);
    }
  };

  const handleConfirmAddParsedTask = () => {
    if (!parsedTaskResult) return;

    const matchedSubject =
      studentData.subjects.find(
        (s) =>
          s.name.toLowerCase() === parsedTaskResult.subject.toLowerCase() ||
          (s.code && s.code.toLowerCase() === parsedTaskResult.subject.toLowerCase())
      ) || studentData.subjects[0];

    onAddTaskFromAI({
      title: parsedTaskResult.title,
      subjectId: matchedSubject ? matchedSubject.id : studentData.subjects[0]?.id || 'sub-1',
      subjectName: matchedSubject ? matchedSubject.name : parsedTaskResult.subject || 'General',
      priority: (parsedTaskResult.priority as Priority) || 'medium',
      dueDate: parsedTaskResult.dueDate || new Date().toISOString().split('T')[0],
      durationMinutes: Number(parsedTaskResult.duration) || 45,
      notes: parsedTaskResult.notes || undefined,
    });

    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#ec4899', '#f43f5e'],
    });

    setParsedTaskResult(null);
    setNaturalTaskInput('');
  };

  const currentPlan = studentData.currentStudyPlan;

  // Simple Markdown renderer for chat bubbles
  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    return (
      <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
        {lines.map((line, idx) => {
          // Headings
          if (line.startsWith('### ')) {
            return (
              <h4 key={idx} className="font-bold text-gray-900 text-sm mt-3 mb-1">
                {line.replace('### ', '')}
              </h4>
            );
          }
          if (line.startsWith('## ')) {
            return (
              <h3 key={idx} className="font-extrabold text-pink-700 text-base mt-3 mb-1">
                {line.replace('## ', '')}
              </h3>
            );
          }
          // Bullet points
          if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
            const content = line.trim().replace(/^[-*]\s+/, '');
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-pink-500 font-bold">•</span>
                <span dangerouslySetInnerHTML={{ __html: formatBold(content) }} />
              </div>
            );
          }
          // Numbered items
          if (/^\d+\.\s+/.test(line.trim())) {
            return (
              <div key={idx} className="pl-2 font-medium">
                <span dangerouslySetInnerHTML={{ __html: formatBold(line) }} />
              </div>
            );
          }
          if (!line.trim()) {
            return <div key={idx} className="h-1" />;
          }
          return <p key={idx} dangerouslySetInnerHTML={{ __html: formatBold(line) }} />;
        })}
      </div>
    );
  };

  const formatBold = (str: string) => {
    return str
      .replace(/`([^`]+)`/g, '<code class="bg-pink-100/80 text-pink-900 text-xs px-1.5 py-0.5 rounded font-mono font-medium">$1</code>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-gray-900">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="text-pink-700 font-medium">$1</em>');
  };

  return (
    <div id="ai-assistant-view" className="space-y-6 max-w-5xl mx-auto">
      {/* Top AI Navigation & Status Header */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-pink-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-pink-400 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            🤖
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">Progress Pal AI Coach</h2>
              <span className="bg-pink-50 text-pink-600 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-pink-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-pulse" />
                Gemini 3.7 Online
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Personalized guidance grounded in your {studentData.subjects.length} subjects & {studentData.tasks.filter((t) => !t.completed).length} pending tasks
            </p>
          </div>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center gap-1.5 bg-pink-50/70 p-1 rounded-2xl border border-pink-100">
          <button
            id="ai-tab-chat"
            onClick={() => setActiveTab('chat')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-white text-pink-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Chat Coach
          </button>
          <button
            id="ai-tab-planner"
            onClick={() => setActiveTab('planner')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'planner'
                ? 'bg-white text-pink-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Today's Plan
          </button>
          <button
            id="ai-tab-task-creator"
            onClick={() => setActiveTab('task_creator')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'task_creator'
                ? 'bg-white text-pink-600 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            NL Task Parser
          </button>
        </div>
      </div>

      {/* ERROR ALERT */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl flex items-center justify-between text-xs text-rose-700 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: CHAT COACH */}
      {activeTab === 'chat' && (
        <div className="bg-white rounded-3xl border border-pink-100 shadow-lg flex flex-col h-[600px] overflow-hidden">
          {/* Chat Header Actions */}
          <div className="p-4 px-6 border-b border-pink-50 flex items-center justify-between bg-pink-50/30">
            <div className="flex items-center gap-2">
              <span className="text-xl">🤖</span>
              <h2 className="font-bold text-pink-700 text-sm">AI Study Assistant</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleGeneratePlan()}
                className="text-xs font-bold text-pink-500 border border-pink-200 px-3 py-1 rounded-full hover:bg-pink-100 transition-colors"
              >
                Generate Today's Plan
              </button>
              <button
                onClick={onClearChat}
                className="text-xs text-slate-400 hover:text-rose-600 flex items-center gap-1 transition-colors ml-2"
                title="Clear conversation history"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Messages Timeline */}
          <div className="flex-1 p-6 space-y-4 overflow-y-auto">
            {studentData.chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-8 h-8 rounded-lg bg-pink-400 flex items-center justify-center text-white text-xs font-bold shrink-0">
                    AI
                  </div>
                )}

                <div
                  className={`p-3.5 sm:p-4 text-sm max-w-[80%] ${
                    msg.sender === 'user'
                      ? 'bg-pink-500 text-white rounded-2xl rounded-tr-none shadow-xs'
                      : 'bg-slate-100 text-slate-800 rounded-2xl rounded-tl-none'
                  }`}
                >
                  {msg.sender === 'user' ? (
                    <p className="text-sm font-medium">{msg.text}</p>
                  ) : (
                    renderMarkdown(msg.text)
                  )}

                  <div
                    className={`text-[10px] mt-1.5 font-normal text-right ${
                      msg.sender === 'user' ? 'text-pink-100' : 'text-slate-400'
                    }`}
                  >
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-pink-200 text-pink-700 flex items-center justify-center font-bold text-xs shrink-0">
                    {studentData.profile.name.charAt(0)}
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start animate-in fade-in">
                <div className="w-8 h-8 rounded-lg bg-pink-400 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  AI
                </div>
                <div className="bg-slate-100 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 text-xs text-pink-600 font-semibold">
                  <Loader2 className="w-4 h-4 animate-spin text-pink-500" />
                  <span>Analyzing your study data & formulating advice...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggested Prompt Chips */}
          <div className="p-2.5 px-4 bg-slate-50/80 border-t border-pink-50 overflow-x-auto no-scrollbar flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 shrink-0">Suggestions:</span>
            {SUGGESTED_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleChatSubmit(undefined, q)}
                disabled={isLoading}
                className="text-[11px] bg-white hover:bg-pink-50 text-slate-700 hover:text-pink-600 px-3 py-1.5 rounded-full border border-pink-200 font-semibold shrink-0 transition-all active:scale-95 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <div className="p-4 border-t border-pink-50 bg-white">
            <form onSubmit={(e) => handleChatSubmit(e)} className="relative">
              <input
                id="ai-chat-input"
                type="text"
                placeholder='Ask AI something... (e.g. "What should I study today?", "Add a task for tomorrow")'
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                disabled={isLoading}
                className="w-full bg-slate-50 border-none rounded-xl py-3 pl-4 pr-12 text-sm focus:ring-2 focus:ring-pink-400 outline-none text-slate-800 placeholder-slate-400"
              />
              <button
                id="ai-chat-send-btn"
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="absolute right-2 top-2 p-1.5 bg-pink-500 hover:bg-pink-600 text-white rounded-lg disabled:opacity-40 transition-all cursor-pointer"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 2: TODAY'S STUDY PLANNER */}
      {activeTab === 'planner' && (
        <div className="space-y-6">
          {/* Planner Generator Hero */}
          <div className="bg-gradient-to-r from-pink-500 to-rose-400 rounded-3xl p-6 text-white shadow-md shadow-pink-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Intelligent Schedule Generator</span>
              </div>
              <h3 className="text-xl font-bold">Generate Today's Custom Study Plan</h3>
              <p className="text-xs sm:text-sm text-pink-100 mt-1 max-w-xl">
                Gemini analyzes your pending deadlines, lowest progress subjects, and daily study goal to construct an optimal study schedule.
              </p>
            </div>

            <button
              onClick={handleGeneratePlan}
              disabled={isGeneratingPlan}
              className="bg-white hover:bg-pink-50 text-pink-700 px-6 py-3.5 rounded-2xl font-extrabold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-75 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${isGeneratingPlan ? 'animate-spin' : ''}`} />
              <span>{isGeneratingPlan ? 'Building Schedule...' : 'Regenerate Plan'}</span>
            </button>
          </div>

          {/* Current Plan Cards */}
          {currentPlan ? (
            <div className="bg-white rounded-3xl p-6 border border-pink-100 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Today's Schedule</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{currentPlan.summary}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold bg-pink-100 text-pink-700 px-3 py-1 rounded-full border border-pink-200">
                    Primary Focus: {currentPlan.dailyFocusSubject}
                  </span>
                  <span className="text-xs font-semibold text-gray-500">
                    {Math.round((currentPlan.totalEstimatedMinutes / 60) * 10) / 10} hrs estimated
                  </span>
                </div>
              </div>

              {/* Schedule Timeline Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentPlan.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                      item.completed
                        ? 'bg-gray-50 border-gray-200 opacity-60'
                        : 'bg-white border-pink-100 hover:border-pink-300 shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-pink-100 text-pink-700 font-bold text-[11px] flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-pink-700 uppercase tracking-wide">
                            {item.subject}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            item.priority === 'high'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {item.priority}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-gray-900 mt-2">{item.topic}</h4>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">{item.reasoning}</p>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                      <div className="flex items-center gap-1.5 text-xs text-gray-600 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-pink-500" />
                        <span>{item.durationMinutes} minutes</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            const sub = studentData.subjects.find(
                              (s) => s.name.toLowerCase() === item.subject.toLowerCase()
                            );
                            if (sub) onStartSessionForSubject(sub.id);
                          }}
                          className="px-2.5 py-1 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold transition-all flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 fill-pink-600" />
                          <span>Start</span>
                        </button>

                        <button
                          onClick={() => onTogglePlanItem(item.id)}
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                            item.completed
                              ? 'bg-emerald-500 text-white'
                              : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{item.completed ? 'Done' : 'Mark Done'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* AI Study Tips */}
              {currentPlan.aiTips && currentPlan.aiTips.length > 0 && (
                <div className="bg-pink-50/50 rounded-2xl p-4 border border-pink-100 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-pink-700 uppercase tracking-wider">
                    <Lightbulb className="w-4 h-4 text-pink-500" />
                    <span>AI Pro Study Tips for Today</span>
                  </div>
                  <ul className="space-y-1 text-xs text-gray-600">
                    {currentPlan.aiTips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-pink-500">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-3xl border border-pink-100 space-y-3">
              <Calendar className="w-12 h-12 text-pink-300 mx-auto" />
              <h4 className="text-base font-bold text-gray-800">No Study Plan Generated Yet</h4>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Click the button above to let Gemini synthesize your subject stats and deadlines into a balanced daily schedule.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NATURAL LANGUAGE TASK CREATOR */}
      {activeTab === 'task_creator' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-100 shadow-xs space-y-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Natural Language Task Parser</h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Speak or write naturally in plain text, and Gemini will convert your text into a fully structured study task with dates, duration, subject, and priority.
            </p>
          </div>

          <form onSubmit={handleParseNaturalTask} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Type your task request in natural English:
              </label>
              <textarea
                rows={3}
                placeholder='e.g. "Add a high priority DBMS task to study normalization tomorrow for 1 hour"'
                value={naturalTaskInput}
                onChange={(e) => setNaturalTaskInput(e.target.value)}
                disabled={isParsingTask}
                className="w-full p-4 bg-gray-50 rounded-2xl border border-pink-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-pink-400 focus:bg-white resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!naturalTaskInput.trim() || isParsingTask}
                className="bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white px-6 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-all shadow-sm shadow-pink-200 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isParsingTask ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing with Gemini...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Parse & Extract Task</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Extracted JSON Preview Card */}
          {parsedTaskResult && (
            <div className="bg-pink-50/60 rounded-3xl p-5 border border-pink-200 space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <h4 className="font-bold text-gray-900 text-sm">Extracted Structured Task</h4>
                </div>
                <span className="text-[11px] font-bold bg-white text-pink-700 px-3 py-1 rounded-full border border-pink-200">
                  Ready to Add
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-3 rounded-xl border border-pink-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Title</span>
                  <p className="text-xs font-bold text-gray-900 truncate mt-0.5">
                    {parsedTaskResult.title}
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-pink-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Subject</span>
                  <p className="text-xs font-bold text-pink-700 truncate mt-0.5">
                    {parsedTaskResult.subject}
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-pink-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Priority</span>
                  <p className="text-xs font-bold text-rose-600 uppercase mt-0.5">
                    {parsedTaskResult.priority}
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-pink-100">
                  <span className="text-[10px] font-bold text-gray-400 uppercase">Duration & Due</span>
                  <p className="text-xs font-bold text-gray-800 truncate mt-0.5">
                    {parsedTaskResult.duration}m • {parsedTaskResult.dueDate}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setParsedTaskResult(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAddParsedTask}
                  className="px-5 py-2 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow-sm shadow-pink-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Confirm & Add to Tasks</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
