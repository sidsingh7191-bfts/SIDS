import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Flame,
  NotebookPen,
  Pause,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  RotateCcw,
  Search,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import {
  PomodoroMode,
  ProgressSubTab,
  ReportPeriod,
  TaskCategory,
} from '../../types/planner';
import {
  calculateBestStreak,
  calculateStreak,
  formatDateTime,
  getLastNDays,
  isWithinPeriod,
  parseLocalDate,
  toLocalDateKey,
} from '../../utils/dates';
import { HorizontalBreakdown, SimpleBarChart } from '../Charts';
import { ProgressRing } from '../ProgressRing';

const CATEGORY_LIST: TaskCategory[] = ['Work', 'Personal', 'Health', 'Study', 'Finance', 'Other'];

export const ProgressView: React.FC = () => {
  const {
    data,
    progressSubTab,
    setProgressSubTab,
    openQuickAdd,
    toggleHabitDate,
    deleteHabit,
    togglePinNote,
    deleteNote,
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
  } = usePlanner();

  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('weekly');
  const [noteSearch, setNoteSearch] = useState('');

  const today = toLocalDateKey();
  const last7Days = useMemo(() => getLastNDays(7), []);

  // Analytics computations
  const periodCompletedTasks = useMemo(
    () =>
      data.tasks.filter((t) => t.completed && t.completedAt && isWithinPeriod(t.completedAt, reportPeriod)),
    [data.tasks, reportPeriod]
  );

  const periodFocusSessions = useMemo(
    () =>
      data.pomodoroSessions.filter(
        (s) => s.mode === 'focus' && isWithinPeriod(s.completedAt, reportPeriod)
      ),
    [data.pomodoroSessions, reportPeriod]
  );

  const totalFocusMinutes = periodFocusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const completionRate =
    data.tasks.length > 0
      ? Math.round((data.tasks.filter((t) => t.completed).length / data.tasks.length) * 100)
      : 0;

  const last7TaskBars = useMemo(() => {
    return last7Days.map((dk) => {
      const done = data.tasks.filter(
        (t) => t.completed && t.completedAt && toLocalDateKey(new Date(t.completedAt)) === dk
      ).length;
      const lbl = parseLocalDate(dk).toLocaleDateString('en-US', { weekday: 'short' });
      return {
        label: lbl,
        value: done,
        hint: `${dk}: ${done} task${done === 1 ? '' : 's'} completed`,
      };
    });
  }, [data.tasks, last7Days]);

  const last7FocusBars = useMemo(() => {
    return last7Days.map((dk) => {
      const mins = data.pomodoroSessions
        .filter((s) => s.mode === 'focus' && toLocalDateKey(new Date(s.completedAt)) === dk)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const lbl = parseLocalDate(dk).toLocaleDateString('en-US', { weekday: 'short' });
      return {
        label: lbl,
        value: mins,
        hint: `${dk}: ${mins} focus min logged`,
      };
    });
  }, [data.pomodoroSessions, last7Days]);

  const categoryBreakdown = useMemo(() => {
    return CATEGORY_LIST.map((cat) => {
      const subset = data.tasks.filter((t) => t.category === cat);
      return {
        label: cat,
        count: subset.length,
        completed: subset.filter((t) => t.completed).length,
      };
    }).filter((item) => item.count > 0);
  }, [data.tasks]);

  // History list
  const historyTasks = useMemo(() => {
    return data.tasks
      .filter((t) => t.completed && t.completedAt && isWithinPeriod(t.completedAt, reportPeriod))
      .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
  }, [data.tasks, reportPeriod]);

  // Notes filtered & pinned first
  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    return data.notes
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [data.notes, noteSearch]);

  // Pomodoro progress math
  const totalModeSeconds = getPomodoroDuration(pomodoroMode) * 60;
  const pomoProgress = ((totalModeSeconds - pomodoroSecondsLeft) / totalModeSeconds) * 100;
  const pomoMM = String(Math.floor(pomodoroSecondsLeft / 60)).padStart(2, '0');
  const pomoSS = String(pomodoroSecondsLeft % 60).padStart(2, '0');

  const tabs: { id: ProgressSubTab; label: string }[] = [
    { id: 'analytics', label: 'Analytics' },
    { id: 'habits', label: 'Habits' },
    { id: 'focus', label: 'Focus' },
    { id: 'history', label: 'History' },
    { id: 'notes', label: 'Notes' },
  ];

  const primaryAction =
    progressSubTab === 'habits'
      ? { label: 'New Habit', entity: 'habit' as const }
      : progressSubTab === 'notes'
      ? { label: 'New Note', entity: 'note' as const }
      : null;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Progress & Tools</h1>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Track analytics, habit streaks, Pomodoro focus sessions, completed history, and notes.
          </p>
        </div>

        {primaryAction && (
          <button
            type="button"
            onClick={() => openQuickAdd(primaryAction.entity)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            {primaryAction.label}
          </button>
        )}
      </div>

      {/* Scrollable segmented sub-tabs */}
      <div className="flex overflow-x-auto pb-1">
        <div className="inline-flex p-1 rounded-2xl bg-[#171717] border border-white/[0.06] shrink-0">
          {tabs.map((tab) => {
            const active = progressSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProgressSubTab(tab.id)}
                className={`min-h-[40px] px-4 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#00C853] text-[#080808]' : 'text-[#A3A3A3] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ANALYTICS TAB */}
      {progressSubTab === 'analytics' && (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            {(['daily', 'weekly', 'monthly'] as ReportPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setReportPeriod(p)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                  reportPeriod === p
                    ? 'bg-white text-[#080808]'
                    : 'bg-[#171717] text-[#A3A3A3] hover:text-white border border-white/[0.06]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#171717] rounded-2xl p-5 border border-white/[0.06]">
              <p className="text-xs text-[#A3A3A3]">Completion Rate</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-[#00C853] tabular-nums">{completionRate}%</p>
              <p className="mt-1 text-xs text-[#737373]">Overall tasks finished</p>
            </div>
            <div className="bg-[#171717] rounded-2xl p-5 border border-white/[0.06]">
              <p className="text-xs text-[#A3A3A3]">Tasks Done ({reportPeriod})</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                {periodCompletedTasks.length}
              </p>
              <p className="mt-1 text-xs text-[#737373]">Logged completions</p>
            </div>
            <div className="bg-[#171717] rounded-2xl p-5 border border-white/[0.06]">
              <p className="text-xs text-[#A3A3A3]">Focus Time ({reportPeriod})</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                {totalFocusMinutes}m
              </p>
              <p className="mt-1 text-xs text-[#737373]">{periodFocusSessions.length} sessions</p>
            </div>
            <div className="bg-[#171717] rounded-2xl p-5 border border-white/[0.06]">
              <p className="text-xs text-[#A3A3A3]">Goals Achieved</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">
                {data.goals.filter((g) => g.completed).length}/{data.goals.length}
              </p>
              <p className="mt-1 text-xs text-[#737373]">Milestones reached</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] space-y-5">
              <div>
                <h2 className="text-base font-semibold text-white">Tasks Completed (Last 7 Days)</h2>
                <p className="text-xs text-[#737373] mt-0.5">Daily execution cadence</p>
              </div>
              <SimpleBarChart data={last7TaskBars} height={180} />
            </div>

            <div className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] space-y-5">
              <div>
                <h2 className="text-base font-semibold text-white">Focus Minutes (Last 7 Days)</h2>
                <p className="text-xs text-[#737373] mt-0.5">Pomodoro deep work logged</p>
              </div>
              <SimpleBarChart data={last7FocusBars} height={180} unit="m" />
            </div>
          </div>

          <div className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] space-y-5">
            <div>
              <h2 className="text-base font-semibold text-white">Completion by Category</h2>
              <p className="text-xs text-[#737373] mt-0.5">Distribution of work across life areas</p>
            </div>
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm text-[#737373] py-4">Add tasks to view category analytics.</p>
            ) : (
              <HorizontalBreakdown items={categoryBreakdown} />
            )}
          </div>
        </div>
      )}

      {/* HABITS TAB */}
      {progressSubTab === 'habits' && (
        <div className="space-y-4">
          {data.habits.length === 0 ? (
            <div className="bg-[#171717] rounded-3xl p-10 text-center border border-white/[0.06]">
              <Flame className="w-8 h-8 text-[#737373] mx-auto mb-3" />
              <p className="text-sm font-medium text-white">No habits tracked yet</p>
              <button
                type="button"
                onClick={() => openQuickAdd('habit')}
                className="mt-4 min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm text-white cursor-pointer"
              >
                Create your first habit
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {data.habits.map((habit) => {
                const streak = calculateStreak(habit.completedDates);
                const best = calculateBestStreak(habit.completedDates);
                const weekDone = last7Days.filter((dk) => habit.completedDates.includes(dk)).length;
                const weekPct = Math.min(100, Math.round((weekDone / Math.max(1, habit.targetPerWeek)) * 100));
                const doneToday = habit.completedDates.includes(today);
                return (
                  <article
                    key={habit.id}
                    className="bg-[#171717] rounded-3xl p-5 sm:p-6 border border-white/[0.06] space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-white truncate">{habit.title}</h3>
                        <p className="text-xs text-[#A3A3A3] mt-0.5">
                          {habit.category} · Target {habit.targetPerWeek}/week · Streak{' '}
                          <span className="font-mono text-[#00C853] tabular-nums">{streak}d</span> · Best{' '}
                          <span className="font-mono text-white tabular-nums">{best}d</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleHabitDate(habit.id, today)}
                          className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            doneToday
                              ? 'bg-[#00C853] text-[#080808]'
                              : 'bg-white/[0.08] text-white hover:bg-white/[0.14]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          {doneToday ? 'Done Today' : 'Check In'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openQuickAdd('habit', habit.id)}
                          aria-label={`Edit ${habit.title}`}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#A3A3A3] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHabit(habit.id)}
                          aria-label={`Delete ${habit.title}`}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#A3A3A3] hover:text-red-400 hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* 7-day interactive grid */}
                    <div className="grid grid-cols-7 gap-2 pt-2">
                      {last7Days.map((dk) => {
                        const checked = habit.completedDates.includes(dk);
                        const dayLetter = parseLocalDate(dk).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
                        const dayNum = Number(dk.split('-')[2]);
                        return (
                          <button
                            key={dk}
                            type="button"
                            onClick={() => toggleHabitDate(habit.id, dk)}
                            aria-label={`${habit.title} on ${dk}: ${checked ? 'completed' : 'not completed'}`}
                            className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                              checked
                                ? 'bg-[#00C853] text-[#080808]'
                                : 'bg-[#080808] text-[#A3A3A3] hover:bg-white/[0.08] border border-white/[0.06]'
                            }`}
                          >
                            <span className="text-[10px] font-medium">{dayLetter}</span>
                            <span className="font-mono text-xs font-semibold tabular-nums">{dayNum}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#737373]">
                      <span>Weekly progress: {weekDone}/{habit.targetPerWeek} days</span>
                      <span className="font-mono text-[#00C853] tabular-nums">{weekPct}%</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* POMODORO FOCUS TAB */}
      {progressSubTab === 'focus' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-[#171717] rounded-3xl p-6 sm:p-8 border border-white/[0.06] flex flex-col items-center text-center gap-6">
            <div className="inline-flex p-1 rounded-2xl bg-[#080808] border border-white/[0.06]">
              {([
                { id: 'focus', label: 'Focus · 25m' },
                { id: 'short', label: 'Short · 5m' },
                { id: 'long', label: 'Long · 15m' },
              ] as { id: PomodoroMode; label: string }[]).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectPomodoroMode(m.id)}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    pomodoroMode === m.id ? 'bg-[#00C853] text-[#080808]' : 'text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="py-2">
              <ProgressRing
                value={pomoProgress}
                size={228}
                strokeWidth={12}
                label={`${pomoMM}:${pomoSS}`}
                sublabel={
                  pomodoroMode === 'focus'
                    ? 'Deep Focus'
                    : pomodoroMode === 'short'
                    ? 'Short Break'
                    : 'Long Break'
                }
              />
            </div>

            <div className="w-full max-w-sm">
              <input
                type="text"
                value={pomodoroTaskTitle}
                onChange={(e) => setPomodoroTaskTitle(e.target.value)}
                placeholder="What are you focusing on? (optional)"
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#080808] text-sm text-white text-center placeholder:text-[#737373] border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
              />
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetPomodoro}
                aria-label="Reset timer"
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] text-white cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={togglePomodoroRunning}
                className="min-h-[52px] px-8 rounded-2xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {pomodoroRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                {pomodoroRunning ? 'Pause' : 'Start'}
              </button>

              <button
                type="button"
                onClick={completePomodoroNow}
                aria-label="Complete and log session now"
                title="Complete & log session"
                className="min-w-[48px] min-h-[48px] inline-flex items-center justify-center rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] text-white cursor-pointer"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#171717] rounded-3xl p-6 border border-white/[0.06] flex flex-col">
            <h2 className="text-base font-semibold text-white">Recent Focus Sessions</h2>
            <p className="text-xs text-[#737373] mt-0.5 mb-4">
              {data.pomodoroSessions.filter((s) => s.mode === 'focus').reduce((acc, s) => acc + s.durationMinutes, 0)} total focus minutes logged
            </p>
            {data.pomodoroSessions.length === 0 ? (
              <p className="text-sm text-[#737373] py-6 text-center">Complete a timer block to record it here.</p>
            ) : (
              <ul className="divide-y divide-white/[0.06] max-h-[340px] overflow-y-auto">
                {data.pomodoroSessions.slice(0, 12).map((s) => (
                  <li key={s.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {s.taskTitle || (s.mode === 'focus' ? 'Focus Session' : s.mode === 'short' ? 'Short Break' : 'Long Break')}
                      </p>
                      <p className="text-xs text-[#737373] mt-0.5">{formatDateTime(s.completedAt)}</p>
                    </div>
                    <span className="font-mono text-xs text-[#00C853] tabular-nums shrink-0">
                      {s.durationMinutes} min
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* HISTORY TAB */}
      {progressSubTab === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(['daily', 'weekly', 'monthly'] as ReportPeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setReportPeriod(p)}
                  className={`min-h-[38px] px-4 rounded-xl text-xs font-medium capitalize transition-colors cursor-pointer ${
                    reportPeriod === p
                      ? 'bg-[#00C853] text-[#080808]'
                      : 'bg-[#171717] text-[#A3A3A3] hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {p} report
                </button>
              ))}
            </div>
            <p className="text-xs text-[#A3A3A3] font-mono tabular-nums">
              {historyTasks.length} completed task{historyTasks.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="bg-[#171717] rounded-3xl border border-white/[0.06] overflow-hidden">
            {historyTasks.length === 0 ? (
              <div className="p-10 text-center">
                <CheckCircle2 className="w-8 h-8 text-[#737373] mx-auto mb-3" />
                <p className="text-sm font-medium text-white">No completed tasks in this period</p>
                <p className="text-xs text-[#737373] mt-1">Finished tasks are recorded automatically with date and time.</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {historyTasks.map((t) => (
                  <li key={t.id} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#00C853]/15 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 text-[#00C853]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{t.title}</p>
                        <p className="text-xs text-[#737373] mt-0.5">
                          {t.category} · {t.priority[0].toUpperCase() + t.priority.slice(1)} priority
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-[#A3A3A3] tabular-nums shrink-0 text-right">
                      {t.completedAt ? formatDateTime(t.completedAt) : t.dueDate}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* NOTES TAB */}
      {progressSubTab === 'notes' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={noteSearch}
              onChange={(e) => setNoteSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-[#171717] text-sm text-white placeholder:text-[#737373] border border-white/[0.06] focus:outline-none focus:border-[#00C853]"
            />
          </div>

          {filteredNotes.length === 0 ? (
            <div className="bg-[#171717] rounded-3xl p-10 text-center border border-white/[0.06]">
              <NotebookPen className="w-8 h-8 text-[#737373] mx-auto mb-3" />
              <p className="text-sm font-medium text-white">No notes yet</p>
              <button
                type="button"
                onClick={() => openQuickAdd('note')}
                className="mt-4 min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm text-white cursor-pointer"
              >
                Create a note
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNotes.map((note) => (
                <article
                  key={note.id}
                  className="bg-[#171717] rounded-3xl p-5 border border-white/[0.06] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#737373]">
                          {note.category}
                          {note.pinned ? ' · Pinned' : ''}
                        </p>
                        <h3 className="text-base font-semibold text-white mt-0.5 truncate">{note.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePinNote(note.id)}
                        aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                        className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg cursor-pointer shrink-0 ${
                          note.pinned ? 'text-[#00C853] bg-[#00C853]/10' : 'text-[#737373] hover:text-white hover:bg-white/[0.06]'
                        }`}
                      >
                        {note.pinned ? <Pin className="w-4 h-4" /> : <PinOff className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-sm text-[#A3A3A3] whitespace-pre-line line-clamp-5 leading-relaxed">
                      {note.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                    <span className="text-[11px] text-[#737373] font-mono tabular-nums">
                      {formatDateTime(note.updatedAt)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openQuickAdd('note', note.id)}
                        aria-label={`Edit ${note.title}`}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#A3A3A3] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNote(note.id)}
                        aria-label={`Delete ${note.title}`}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#A3A3A3] hover:text-red-400 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
