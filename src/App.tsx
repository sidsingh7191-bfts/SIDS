/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BarChart3,
  CalendarDays,
  Home,
  Plus,
  Target,
  Timer,
  User,
  WifiOff,
} from 'lucide-react';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { NavTab } from './types/planner';
import { BrandLogo } from './components/BrandLogo';
import { AlarmOverlay } from './components/AlarmOverlay';
import { QuickAddModal } from './components/QuickAddModal';
import { HomeView } from './components/views/HomeView';
import { GoalsView } from './components/views/GoalsView';
import { CalendarView } from './components/views/CalendarView';
import { ProgressView } from './components/views/ProgressView';
import { ProfileView } from './components/views/ProfileView';
import { useOnlineStatus, usePWAInstall } from './utils/pwa';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'profile', label: 'Profile', icon: User },
];

const AppShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    setProgressSubTab,
    openQuickAdd,
    toast,
    pomodoroRunning,
    pomodoroSecondsLeft,
  } = usePlanner();
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const pomoMM = String(Math.floor(pomodoroSecondsLeft / 60)).padStart(2, '0');
  const pomoSS = String(pomodoroSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#080808] text-white flex flex-col lg:flex-row">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#0D0D0D] border-r border-white/[0.06] px-5 py-6 justify-between">
        <div className="space-y-8">
          <div className="flex items-center gap-3 px-1">
            <BrandLogo size={38} rounded="rounded-xl" />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              SIDS
            </span>
          </div>

          <button
            type="button"
            onClick={() => openQuickAdd('task')}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Quick Add
          </button>

          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171717] text-[#00C853]'
                      : 'text-[#A3A3A3] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-white/[0.06]">
          {pomodoroRunning && (
            <button
              type="button"
              onClick={() => {
                setProgressSubTab('focus');
                setActiveTab('progress');
              }}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#171717] border border-[#00C853]/30 flex items-center justify-between text-xs cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-white font-medium">
                <Timer className="w-4 h-4 text-[#00C853]" />
                Focus Timer
              </span>
              <span className="font-mono text-[#00C853] tabular-nums">{pomoMM}:{pomoSS}</span>
            </button>
          )}

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white cursor-pointer whitespace-nowrap"
            >
              Install App
            </button>
          )}

          <p className="text-[11px] text-[#737373] px-1">
            Plan Your Day. Achieve Your Goals.
          </p>
        </div>
      </aside>

      {/* Mobile Compact Sticky Header (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-[#080808]/95 backdrop-blur-md border-b border-white/[0.06] px-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size={30} rounded="rounded-lg" />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            SIDS
          </span>
        </div>

        <button
          type="button"
          onClick={() => openQuickAdd('task')}
          aria-label="Quick add"
          className="min-h-[38px] px-3.5 rounded-xl bg-[#00C853] text-[#080808] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          New
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-24 lg:pb-10">
        {activeTab === 'home' && <HomeView />}
        {activeTab === 'goals' && <GoalsView />}
        {activeTab === 'calendar' && <CalendarView />}
        {activeTab === 'progress' && <ProgressView />}
        {activeTab === 'profile' && <ProfileView />}
      </main>

      {/* Mobile Fixed 5-Tab Bottom Navigation (64px + safe area) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0D0D0D]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#00C853]' : 'text-[#737373] hover:text-white'
                }`}
              >
                <Icon className="w-[21px] h-[21px]" />
                <span className="text-[10px] font-medium tracking-tight leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#171717] border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5 text-amber-400" />
          Offline Mode · Local data active
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 rounded-xl bg-[#171717] border border-[#00C853]/40 px-4 py-2.5 text-xs font-medium text-white shadow-xl animate-fade-up"
        >
          {toast}
        </div>
      )}

      <QuickAddModal />
      <AlarmOverlay />
    </div>
  );
};

export default function App() {
  return (
    <PlannerProvider>
      <AppShell />
    </PlannerProvider>
  );
}
