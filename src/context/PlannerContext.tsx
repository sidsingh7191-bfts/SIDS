import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alarm,
  AppData,
  Goal,
  Habit,
  NavTab,
  GoalsSubTab,
  ProgressSubTab,
  Note,
  PomodoroMode,
  PomodoroSession,
  QuickAddEntity,
  Task,
  UserProfile,
  UserSettings,
} from '../types/planner';
import { createSeedData } from '../data/seed';
import { playFocusCompleteChime, startAlarmLoop, stopAlarmLoop } from '../utils/audio';
import { showBrowserNotification } from '../utils/pwa';
import { toLocalDateKey } from '../utils/dates';

const STORAGE_KEY = 'sids_smart_daily_planner_v1';

const POMODORO_DURATIONS: Record<PomodoroMode, number> = {
  focus: 25,
  short: 5,
  long: 15,
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadInitialData(): AppData {
  if (typeof window === 'undefined') return createSeedData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const seed = createSeedData();
    return {
      version: parsed.version ?? 1,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks,
      goals: Array.isArray(parsed.goals) ? parsed.goals : seed.goals,
      alarms: Array.isArray(parsed.alarms) ? parsed.alarms : seed.alarms,
      habits: Array.isArray(parsed.habits) ? parsed.habits : seed.habits,
      notes: Array.isArray(parsed.notes) ? parsed.notes : seed.notes,
      pomodoroSessions: Array.isArray(parsed.pomodoroSessions) ? parsed.pomodoroSessions : seed.pomodoroSessions,
      profile: { ...seed.profile, ...(parsed.profile || {}) },
      settings: { ...seed.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return createSeedData();
  }
}

export interface QuickAddState {
  open: boolean;
  entity: QuickAddEntity;
  editingId?: string | null;
  defaultDate?: string;
}

interface PlannerContextValue {
  data: AppData;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  goalsSubTab: GoalsSubTab;
  setGoalsSubTab: (sub: GoalsSubTab) => void;
  progressSubTab: ProgressSubTab;
  setProgressSubTab: (sub: ProgressSubTab) => void;
  selectedDate: string;
  setSelectedDate: (dateKey: string) => void;
  quickAdd: QuickAddState;
  openQuickAdd: (entity: QuickAddEntity, editingId?: string | null, defaultDate?: string) => void;
  closeQuickAdd: () => void;
  toast: string | null;
  showToast: (msg: string) => void;

  // CRUD
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;

  addGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'completed'>) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;

  addAlarm: (alarm: Omit<Alarm, 'id' | 'createdAt'>) => void;
  updateAlarm: (id: string, patch: Partial<Alarm>) => void;
  toggleAlarm: (id: string) => void;
  deleteAlarm: (id: string) => void;
  ringingAlarm: Alarm | null;
  triggerAlarmTest: (alarm: Alarm) => void;
  snoozeRingingAlarm: (minutes?: number) => void;
  dismissRingingAlarm: () => void;

  addHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'completedDates'>) => void;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  toggleHabitDate: (id: string, dateKey: string) => void;
  deleteHabit: (id: string) => void;

  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateNote: (id: string, patch: Partial<Note>) => void;
  togglePinNote: (id: string) => void;
  deleteNote: (id: string) => void;

  updateProfile: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  exportBackup: () => string;
  importBackup: (json: string) => { ok: boolean; error?: string };
  resetToDemoData: () => void;
  clearAllData: () => void;

  // Pomodoro timer (global so it runs across tab switches)
  pomodoroMode: PomodoroMode;
  pomodoroSecondsLeft: number;
  pomodoroRunning: boolean;
  pomodoroTaskTitle: string;
  setPomodoroTaskTitle: (title: string) => void;
  selectPomodoroMode: (mode: PomodoroMode) => void;
  togglePomodoroRunning: () => void;
  resetPomodoro: () => void;
  completePomodoroNow: () => void;
  getPomodoroDuration: (mode: PomodoroMode) => number;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export const PlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(loadInitialData);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [goalsSubTab, setGoalsSubTab] = useState<GoalsSubTab>('goals');
  const [progressSubTab, setProgressSubTab] = useState<ProgressSubTab>('analytics');
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateKey());
  const [quickAdd, setQuickAdd] = useState<QuickAddState>({ open: false, entity: 'task', editingId: null });
  const [ringingAlarm, setRingingAlarm] = useState<Alarm | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Pomodoro state
  const [pomodoroMode, setPomodoroMode] = useState<PomodoroMode>('focus');
  const [pomodoroSecondsLeft, setPomodoroSecondsLeft] = useState<number>(POMODORO_DURATIONS.focus * 60);
  const [pomodoroRunning, setPomodoroRunning] = useState<boolean>(false);
  const [pomodoroTaskTitle, setPomodoroTaskTitle] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Persist every change permanently to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      showToast('Storage limit reached. Remove large images or export a backup.');
    }
  }, [data, showToast]);

  // Real background alarm checker (runs every second while app is active)
  const ringingRef = useRef<Alarm | null>(null);
  ringingRef.current = ringingAlarm;

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (ringingRef.current) return;
      const now = new Date();
      const nowMs = now.getTime();
      const dateKey = toLocalDateKey(now);
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const hhmm = `${hh}:${mm}`;
      const stamp = `${dateKey} ${hhmm}`;
      const dayOfWeek = now.getDay();

      setData((prev) => {
        let triggered: Alarm | null = null;
        const nextAlarms = prev.alarms.map((alarm) => {
          if (!alarm.enabled || triggered) return alarm;
          if (alarm.snoozedUntil && nowMs >= alarm.snoozedUntil) {
            triggered = alarm;
            return { ...alarm, snoozedUntil: undefined, lastTriggeredDate: stamp };
          }
          if (
            alarm.time === hhmm &&
            alarm.lastTriggeredDate !== stamp &&
            (alarm.days.length === 0 || alarm.days.includes(dayOfWeek))
          ) {
            triggered = alarm;
            return {
              ...alarm,
              lastTriggeredDate: stamp,
              snoozedUntil: undefined,
              enabled: alarm.days.length === 0 ? false : alarm.enabled,
            };
          }
          return alarm;
        });

        if (triggered) {
          const fired: Alarm = triggered;
          setRingingAlarm(fired);
          startAlarmLoop(fired.sound);
          if (prev.settings.notificationsEnabled) {
            showBrowserNotification('SIDS Alarm', fired.title || 'Scheduled reminder');
          }
          return { ...prev, alarms: nextAlarms };
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Pomodoro countdown effect
  const logPomodoroSession = useCallback(
    (mode: PomodoroMode, taskTitle: string) => {
      const session: PomodoroSession = {
        id: makeId('pomo'),
        mode,
        durationMinutes: POMODORO_DURATIONS[mode],
        taskTitle: taskTitle.trim() || undefined,
        completedAt: new Date().toISOString(),
      };
      setData((prev) => {
        if (prev.settings.pomodoroSoundEnabled) {
          playFocusCompleteChime();
        }
        if (prev.settings.notificationsEnabled) {
          const label = mode === 'focus' ? 'Focus session complete!' : 'Break finished!';
          showBrowserNotification('SIDS Focus Timer', label);
        }
        return {
          ...prev,
          pomodoroSessions: [session, ...prev.pomodoroSessions],
        };
      });
      showToast(mode === 'focus' ? 'Focus session logged!' : 'Break complete.');
    },
    [showToast]
  );

  useEffect(() => {
    if (!pomodoroRunning) return;
    const timer = window.setInterval(() => {
      setPomodoroSecondsLeft((prev) => {
        if (prev <= 1) {
          setPomodoroRunning(false);
          logPomodoroSession(pomodoroMode, pomodoroTaskTitle);
          return POMODORO_DURATIONS[pomodoroMode] * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pomodoroRunning, pomodoroMode, pomodoroTaskTitle, logPomodoroSession]);

  const selectPomodoroMode = useCallback((mode: PomodoroMode) => {
    setPomodoroRunning(false);
    setPomodoroMode(mode);
    setPomodoroSecondsLeft(POMODORO_DURATIONS[mode] * 60);
  }, []);

  const togglePomodoroRunning = useCallback(() => {
    setPomodoroRunning((r) => !r);
  }, []);

  const resetPomodoro = useCallback(() => {
    setPomodoroRunning(false);
    setPomodoroSecondsLeft(POMODORO_DURATIONS[pomodoroMode] * 60);
  }, [pomodoroMode]);

  const completePomodoroNow = useCallback(() => {
    setPomodoroRunning(false);
    logPomodoroSession(pomodoroMode, pomodoroTaskTitle);
    setPomodoroSecondsLeft(POMODORO_DURATIONS[pomodoroMode] * 60);
  }, [pomodoroMode, pomodoroTaskTitle, logPomodoroSession]);

  const getPomodoroDuration = useCallback((mode: PomodoroMode) => POMODORO_DURATIONS[mode], []);

  // Quick Add modal helpers
  const openQuickAdd = useCallback((entity: QuickAddEntity, editingId: string | null = null, defaultDate?: string) => {
    setQuickAdd({ open: true, entity, editingId, defaultDate });
  }, []);

  const closeQuickAdd = useCallback(() => {
    setQuickAdd((prev) => ({ ...prev, open: false, editingId: null }));
  }, []);

  // Tasks
  const addTask = useCallback(
    (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => {
      const next: Task = {
        ...task,
        id: makeId('task'),
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, tasks: [next, ...prev.tasks] }));
      showToast('Task added');
    },
    [showToast]
  );

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
    showToast('Task updated');
  }, [showToast]);

  const toggleTask = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : undefined,
            }
          : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    showToast('Task deleted');
  }, [showToast]);

  // Goals
  const addGoal = useCallback(
    (goal: Omit<Goal, 'id' | 'createdAt' | 'completed'>) => {
      const done = goal.progress >= 100;
      const next: Goal = {
        ...goal,
        id: makeId('goal'),
        completed: done,
        completedAt: done ? new Date().toISOString() : undefined,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, goals: [next, ...prev.goals] }));
      showToast('Goal added');
    },
    [showToast]
  );

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== id) return g;
        const progress = patch.progress !== undefined ? patch.progress : patch.completed ? 100 : g.progress;
        const completed = patch.completed !== undefined ? patch.completed : progress >= 100;
        return {
          ...g,
          ...patch,
          progress: completed ? 100 : progress,
          completed,
          completedAt: completed ? g.completedAt || new Date().toISOString() : undefined,
        };
      }),
    }));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setData((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
    showToast('Goal deleted');
  }, [showToast]);

  // Alarms
  const addAlarm = useCallback((alarm: Omit<Alarm, 'id' | 'createdAt'>) => {
    const next: Alarm = {
      ...alarm,
      id: makeId('alarm'),
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, alarms: [...prev.alarms, next] }));
    showToast('Alarm saved');
  }, [showToast]);

  const updateAlarm = useCallback((id: string, patch: Partial<Alarm>) => {
    setData((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
    showToast('Alarm updated');
  }, [showToast]);

  const toggleAlarm = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) => (a.id === id ? { ...a, enabled: !a.enabled, snoozedUntil: undefined } : a)),
    }));
  }, []);

  const deleteAlarm = useCallback((id: string) => {
    setData((prev) => ({ ...prev, alarms: prev.alarms.filter((a) => a.id !== id) }));
    showToast('Alarm deleted');
  }, [showToast]);

  const triggerAlarmTest = useCallback((alarm: Alarm) => {
    setRingingAlarm(alarm);
    startAlarmLoop(alarm.sound);
    if (data.settings.notificationsEnabled) {
      showBrowserNotification('SIDS Alarm Test', alarm.title || 'Alarm active');
    }
  }, [data.settings.notificationsEnabled]);

  const snoozeRingingAlarm = useCallback((minutes?: number) => {
    stopAlarmLoop();
    const target = ringingRef.current;
    if (target) {
      const snoozeMins = minutes ?? target.snoozeMinutes ?? 5;
      const snoozedUntil = Date.now() + snoozeMins * 60 * 1000;
      setData((prev) => ({
        ...prev,
        alarms: prev.alarms.map((a) =>
          a.id === target.id ? { ...a, snoozedUntil, enabled: true } : a
        ),
      }));
      showToast(`Snoozed for ${snoozeMins} min`);
    }
    setRingingAlarm(null);
  }, [showToast]);

  const dismissRingingAlarm = useCallback(() => {
    stopAlarmLoop();
    setRingingAlarm(null);
  }, []);

  // Habits
  const addHabit = useCallback((habit: Omit<Habit, 'id' | 'createdAt' | 'completedDates'>) => {
    const next: Habit = {
      ...habit,
      id: makeId('habit'),
      completedDates: [],
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, habits: [...prev.habits, next] }));
    showToast('Habit added');
  }, [showToast]);

  const updateHabit = useCallback((id: string, patch: Partial<Habit>) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    }));
    showToast('Habit updated');
  }, [showToast]);

  const toggleHabitDate = useCallback((id: string, dateKey: string) => {
    setData((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h;
        const exists = h.completedDates.includes(dateKey);
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== dateKey)
            : [...h.completedDates, dateKey].sort(),
        };
      }),
    }));
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setData((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
    showToast('Habit deleted');
  }, [showToast]);

  // Notes
  const addNote = useCallback((note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const next: Note = {
      ...note,
      id: makeId('note'),
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({ ...prev, notes: [next, ...prev.notes] }));
    showToast('Note saved');
  }, [showToast]);

  const updateNote = useCallback((id: string, patch: Partial<Note>) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
      ),
    }));
    showToast('Note updated');
  }, [showToast]);

  const togglePinNote = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, pinned: !n.pinned, updatedAt: new Date().toISOString() } : n
      ),
    }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setData((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
    showToast('Note deleted');
  }, [showToast]);

  // Profile & Settings
  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setData((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
    showToast('Profile saved');
  }, [showToast]);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const exportBackup = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importBackup = useCallback((json: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(json) as Partial<AppData>;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
        return { ok: false, error: 'Invalid SIDS backup file format.' };
      }
      const seed = createSeedData();
      setData({
        version: 1,
        tasks: parsed.tasks,
        goals: Array.isArray(parsed.goals) ? parsed.goals : [],
        alarms: Array.isArray(parsed.alarms) ? parsed.alarms : [],
        habits: Array.isArray(parsed.habits) ? parsed.habits : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        pomodoroSessions: Array.isArray(parsed.pomodoroSessions) ? parsed.pomodoroSessions : [],
        profile: { ...seed.profile, ...(parsed.profile || {}) },
        settings: { ...seed.settings, ...(parsed.settings || {}) },
      });
      showToast('Backup restored successfully');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not read JSON backup file.' };
    }
  }, [showToast]);

  const resetToDemoData = useCallback(() => {
    setData(createSeedData());
    showToast('Starter data restored');
  }, [showToast]);

  const clearAllData = useCallback(() => {
    setData((prev) => ({
      ...prev,
      tasks: [],
      goals: [],
      alarms: [],
      habits: [],
      notes: [],
      pomodoroSessions: [],
    }));
    showToast('All items cleared');
  }, [showToast]);

  const value = useMemo<PlannerContextValue>(
    () => ({
      data,
      activeTab,
      setActiveTab,
      goalsSubTab,
      setGoalsSubTab,
      progressSubTab,
      setProgressSubTab,
      selectedDate,
      setSelectedDate,
      quickAdd,
      openQuickAdd,
      closeQuickAdd,
      toast,
      showToast,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addGoal,
      updateGoal,
      deleteGoal,
      addAlarm,
      updateAlarm,
      toggleAlarm,
      deleteAlarm,
      ringingAlarm,
      triggerAlarmTest,
      snoozeRingingAlarm,
      dismissRingingAlarm,
      addHabit,
      updateHabit,
      toggleHabitDate,
      deleteHabit,
      addNote,
      updateNote,
      togglePinNote,
      deleteNote,
      updateProfile,
      updateSettings,
      exportBackup,
      importBackup,
      resetToDemoData,
      clearAllData,
      pomodoroMode,
      pomodoroSecondsLeft,
      pomodoroRunning,
      pomodoroTaskTitle,
      setPomodoroTaskTitle,
      selectPomodoroMode,
      togglePomodoroRunning,
      resetPomodoro,
      completePomodoroNow,
      getPomodoroDuration,
    }),
    [
      data,
      activeTab,
      goalsSubTab,
      progressSubTab,
      selectedDate,
      quickAdd,
      openQuickAdd,
      closeQuickAdd,
      toast,
      showToast,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addGoal,
      updateGoal,
      deleteGoal,
      addAlarm,
      updateAlarm,
      toggleAlarm,
      deleteAlarm,
      ringingAlarm,
      triggerAlarmTest,
      snoozeRingingAlarm,
      dismissRingingAlarm,
      addHabit,
      updateHabit,
      toggleHabitDate,
      deleteHabit,
      addNote,
      updateNote,
      togglePinNote,
      deleteNote,
      updateProfile,
      updateSettings,
      exportBackup,
      importBackup,
      resetToDemoData,
      clearAllData,
      pomodoroMode,
      pomodoroSecondsLeft,
      pomodoroRunning,
      pomodoroTaskTitle,
      selectPomodoroMode,
      togglePomodoroRunning,
      resetPomodoro,
      completePomodoroNow,
      getPomodoroDuration,
    ]
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner() {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
