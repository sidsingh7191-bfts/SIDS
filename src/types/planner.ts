export type NavTab = 'home' | 'goals' | 'calendar' | 'progress' | 'profile';
export type GoalsSubTab = 'goals' | 'tasks' | 'alarms';
export type ProgressSubTab = 'analytics' | 'habits' | 'focus' | 'history' | 'notes';
export type Priority = 'low' | 'medium' | 'high';
export type TaskCategory = 'Work' | 'Personal' | 'Health' | 'Study' | 'Finance' | 'Other';
export type AlarmSound = 'pulse' | 'chime' | 'bell' | 'radar';
export type PomodoroMode = 'focus' | 'short' | 'long';
export type CalendarViewMode = 'day' | 'week' | 'month';
export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  completed: boolean;
  completedAt?: string; // ISO timestamp
  goalId?: string;
  createdAt: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  deadline: string; // YYYY-MM-DD
  progress: number; // 0..100
  completed: boolean;
  completedAt?: string;
  category: TaskCategory;
  createdAt: string;
}

export interface Alarm {
  id: string;
  title: string;
  time: string; // HH:mm (24h)
  days: number[]; // 0=Sun..6=Sat; empty means once
  enabled: boolean;
  sound: AlarmSound;
  snoozeMinutes: number;
  lastTriggeredDate?: string; // YYYY-MM-DD HH:mm marker
  snoozedUntil?: number; // epoch ms
  createdAt: string;
}

export interface Habit {
  id: string;
  title: string;
  category: TaskCategory;
  targetPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD[]
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  category: string;
  updatedAt: string;
  createdAt: string;
}

export interface PomodoroSession {
  id: string;
  mode: PomodoroMode;
  durationMinutes: number;
  taskTitle?: string;
  completedAt: string; // ISO timestamp
}

export interface UserSettings {
  notificationsEnabled: boolean;
  defaultAlarmSound: AlarmSound;
  defaultSnoozeMinutes: number;
  pomodoroSoundEnabled: boolean;
  autoStartBreaks: boolean;
  weekStartsOnMonday: boolean;
}

export interface UserProfile {
  name: string;
  tagline: string;
  role: string;
  customLogoUrl?: string; // Data URL uploaded by user
  dailyTaskTarget: number;
  dailyFocusTarget: number; // minutes
}

export interface AppData {
  tasks: Task[];
  goals: Goal[];
  alarms: Alarm[];
  habits: Habit[];
  notes: Note[];
  pomodoroSessions: PomodoroSession[];
  profile: UserProfile;
  settings: UserSettings;
  version: number;
}

export type QuickAddEntity = 'task' | 'goal' | 'alarm' | 'habit' | 'note';
