import React from 'react';
import {
  LayoutDashboard,
  BookOpenCheck,
  CheckSquare,
  Timer,
  BarChart3,
  Bot,
  Settings,
} from 'lucide-react';

export type TabType =
  | 'dashboard'
  | 'subjects'
  | 'tasks'
  | 'timer'
  | 'analytics'
  | 'ai'
  | 'settings';

interface NavigationProps {
  activeTab: TabType | string;
  onChangeTab?: (tab: TabType) => void;
  onTabChange?: (tab: TabType) => void;
  pendingTasksCount: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onChangeTab,
  onTabChange,
  pendingTasksCount,
}) => {
  const handleTabClick = (tab: TabType) => {
    if (onChangeTab) onChangeTab(tab);
    if (onTabChange) onTabChange(tab);
  };
  const tabs = [
    {
      id: 'dashboard' as TabType,
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'subjects' as TabType,
      label: 'Subjects',
      icon: BookOpenCheck,
    },
    {
      id: 'tasks' as TabType,
      label: 'Tasks',
      icon: CheckSquare,
      badge: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
    {
      id: 'timer' as TabType,
      label: 'Study Timer',
      icon: Timer,
    },
    {
      id: 'analytics' as TabType,
      label: 'Progress',
      icon: BarChart3,
    },
    {
      id: 'ai' as TabType,
      label: 'AI Assistant',
      icon: Bot,
      highlight: true,
    },
    {
      id: 'settings' as TabType,
      label: 'Settings',
      icon: Settings,
    },
  ];

  return (
    <nav id="app-navigation" className="bg-white border-b border-pink-100 sticky top-[57px] z-20 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto no-scrollbar py-2.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => handleTabClick(tab.id)}
                className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap relative cursor-pointer ${
                  isActive
                    ? 'bg-pink-50 text-pink-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-pink-50/60'
                }`}
              >
                <Icon
                  className={`w-4 h-4 transition-transform ${
                    isActive ? 'text-pink-600 scale-105' : 'text-slate-400'
                  }`}
                />
                <span>{tab.label}</span>

                {tab.badge !== undefined && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isActive
                        ? 'bg-pink-200 text-pink-700'
                        : 'bg-pink-100 text-pink-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}

                {tab.highlight && !isActive && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500"></span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
