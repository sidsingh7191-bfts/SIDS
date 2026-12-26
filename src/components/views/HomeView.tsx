import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Flame,
  NotebookPen,
  Play,
  Plus,
  RefreshCw,
  Target,
  Timer,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { MOTIVATIONAL_QUOTES } from '../../data/seed';
import {
  calculateStreak,
  formatAlarmDays,
  formatLongDate,
  formatReadableDate,
  formatTime12h,
  getGreeting,
  getNextAlarmOccurrence,
  toLocalDateKey,
} from '../../utils/dates';
import { ProgressRing } from '../ProgressRing';

export const HomeView: React.FC = () => {
  const {
    data,
    setActiveTab,
    setGoalsSubTab,
    setProgressSubTab,
    openQuickAdd,
    toggleTask,
    toggleAlarm,
    pomodoroRunning,
    pomodoroSecondsLeft,
    togglePomodoroRunning,
  } = usePlanner();

  const [quoteIdx, setQuoteIdx] = useState<number>(() => new Date().getDate() % MOTIVATIONAL_QUOTES.length);
  const today = toLocalDateKey();

  const totalTasks = data.tasks.length;
  const completedTasks = data.tasks.filter((t) => t.completed).length;
  const pendingTasks = totalTasks - completedTasks;

  const todayTasks = useMemo(
    () =>
      data.tasks
        .filter((t) => t.dueDate === today)
        .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99')),
    [data.tasks, today]
  );

  const todayCompleted = todayTasks.filter((t) => t.completed).length;
  const dailyPct = todayTasks.length > 0 ? Math.round((todayCompleted / todayTasks.length) * 100) : 0;

  const activeGoals = useMemo(
    () => data.goals.filter((g) => !g.completed).slice(0, 3),
    [data.goals]
  );

  const upcomingAlarms = useMemo(
    () =>
      data.alarms
        .map((a) => ({ alarm: a, next: getNextAlarmOccurrence(a.time, a.days, a.enabled) }))
        .sort((a, b) => Number(b.alarm.enabled) - Number(a.alarm.enabled) || a.alarm.time.localeCompare(b.alarm.time))
        .slice(0, 3),
    [data.alarms]
  );

  const bestCurrentStreak = useMemo(() => {
    if (!data.habits.length) return 0;
    return Math.max(...data.habits.map((h) => calculateStreak(h.completedDates)));
  }, [data.habits]);

  const quote = MOTIVATIONAL_QUOTES[quoteIdx];
  const pomoMin = String(Math.floor(pomodoroSecondsLeft / 60)).padStart(2, '0');
  const pomoSec = String(pomodoroSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Greeting & Hero Daily Summary */}
      <section className="flex flex-col lg:flex-row lg:items-stretch gap-5">
        <div className="flex-1 bg-[#171717] rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-white/[0.06]">
          <div className="space-y-3 max-w-md">
            <p className="text-sm text-[#A3A3A3]">{formatLongDate()}</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
              {getGreeting()}, {data.profile.name || 'Friend'}
            </h1>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              {todayTasks.length === 0
                ? 'Your schedule is open today. Add your top priorities to build momentum.'
                : todayCompleted === todayTasks.length
                ? 'Every task scheduled for today is complete. Strong finish.'
                : `${todayTasks.length - todayCompleted} task${todayTasks.length - todayCompleted === 1 ? '' : 's'} remaining today · ${activeGoals.length} active goal${activeGoals.length === 1 ? '' : 's'}.`}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => openQuickAdd('task', null, today)}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Add Task
              </button>
              <button
                type="button"
                onClick={() => {
                  setProgressSubTab('focus');
                  setActiveTab('progress');
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Timer className="w-4 h-4 text-[#00C853]" />
                {pomodoroRunning ? `${pomoMin}:${pomoSec}` : 'Start Focus'}
              </button>
            </div>
          </div>

          <div className="flex sm:flex-col items-center justify-center gap-3 shrink-0 self-center">
            <ProgressRing
              value={dailyPct}
              size={136}
              strokeWidth={11}
              sublabel={`${todayCompleted}/${todayTasks.length} today`}
            />
          </div>
        </div>

        {/* Quote & Focus Snapshot Card */}
        <div className="lg:w-80 xl:w-96 bg-[#171717] rounded-3xl p-6 flex flex-col justify-between gap-5 border border-white/[0.06]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A3A3A3]">Daily Quote</span>
              <button
                type="button"
                onClick={() => setQuoteIdx((i) => (i + 1) % MOTIVATIONAL_QUOTES.length)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#A3A3A3] hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
                aria-label="Next quote"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <blockquote className="text-[15px] leading-relaxed text-white font-medium">
              “{quote.text}”
            </blockquote>
            <p className="text-xs text-[#737373]">{quote.author}</p>
          </div>

          <div className="pt-4 border-t border-white/[0.07] flex items-center justify-between">
            <div>
              <p className="text-xs text-[#A3A3A3]">Focus Timer</p>
              <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                {pomoMin}:{pomoSec}
              </p>
            </div>
            <button
              type="button"
              onClick={togglePomodoroRunning}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 text-[#00C853]" />
              {pomodoroRunning ? 'Pause' : 'Focus'}
            </button>
          </div>
        </div>
      </section>

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setGoalsSubTab('tasks');
            setActiveTab('goals');
          }}
          className="text-left bg-[#171717] hover:bg-[#1E1E1E] rounded-2xl p-5 border border-white/[0.06] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3A3A3]">Total Tasks</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">{totalTasks}</p>
          <p className="mt-1 text-xs text-[#737373]">Across all dates</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setProgressSubTab('history');
            setActiveTab('progress');
          }}
          className="text-left bg-[#171717] hover:bg-[#1E1E1E] rounded-2xl p-5 border border-white/[0.06] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3A3A3]">Completed</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#00C853] tabular-nums">{completedTasks}</p>
          <p className="mt-1 text-xs text-[#737373]">Logged with timestamp</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setGoalsSubTab('tasks');
            setActiveTab('goals');
          }}
          className="text-left bg-[#171717] hover:bg-[#1E1E1E] rounded-2xl p-5 border border-white/[0.06] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3A3A3]">Pending</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums">{pendingTasks}</p>
          <p className="mt-1 text-xs text-[#737373]">Ready to execute</p>
        </button>

        <button
          type="button"
          onClick={() => {
            setProgressSubTab('habits');
            setActiveTab('progress');
          }}
          className="text-left bg-[#171717] hover:bg-[#1E1E1E] rounded-2xl p-5 border border-white/[0.06] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A3A3A3]">Best Active Streak</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-white tabular-nums inline-flex items-center gap-1.5">
            {bestCurrentStreak}
            <Flame className="w-5 h-5 text-[#00C853]" />
          </p>
          <p className="mt-1 text-xs text-[#737373]">Consecutive days</p>
        </button>
      </section>

      {/* Main 2-column content grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Tasks */}
        <div className="lg:col-span-7 bg-[#171717] rounded-3xl p-6 border border-white/[0.06] flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-white">Today's Tasks</h2>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                {todayCompleted} of {todayTasks.length} completed
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setGoalsSubTab('tasks');
                setActiveTab('goals');
              }}
              className="min-h-[40px] inline-flex items-center gap-1 text-xs font-medium text-[#00C853] hover:text-[#00E676] whitespace-nowrap cursor-pointer"
            >
              Manage all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-[#737373] mb-3" />
              <p className="text-sm text-white font-medium">No tasks scheduled for today</p>
              <p className="text-xs text-[#737373] mt-1">Plan your day with focused action items.</p>
              <button
                type="button"
                onClick={() => openQuickAdd('task', null, today)}
                className="mt-4 min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white cursor-pointer"
              >
                Create today's first task
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {todayTasks.slice(0, 6).map((task) => (
                <li key={task.id} className="flex items-center gap-3 py-3.5 group">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    aria-label={task.completed ? `Mark ${task.title} pending` : `Mark ${task.title} complete`}
                    className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-white/[0.05] transition-colors cursor-pointer shrink-0"
                  >
                    {task.completed ? (
                      <span className="w-6 h-6 rounded-full bg-[#00C853] flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-[#080808] stroke-[3]" />
                      </span>
                    ) : (
                      <Circle className="w-6 h-6 text-[#737373] group-hover:text-[#00C853] transition-colors" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openQuickAdd('task', task.id)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <p className={`text-sm font-medium truncate ${task.completed ? 'line-through text-[#737373]' : 'text-white'}`}>
                      {task.title}
                    </p>
                    <p className="text-xs text-[#737373] mt-0.5 truncate">
                      {task.category}
                      <span aria-hidden="true"> · </span>
                      <span className={task.priority === 'high' && !task.completed ? 'text-white' : ''}>
                        {task.priority[0].toUpperCase() + task.priority.slice(1)} priority
                      </span>
                      {task.dueTime && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{formatTime12h(task.dueTime)}</span>
                        </>
                      )}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right column: Today's Goals + Upcoming Reminders */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Goals Card */}
          <div className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#00C853]" />
                <h2 className="text-base font-semibold text-white">Active Goals</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGoalsSubTab('goals');
                  setActiveTab('goals');
                }}
                className="text-xs font-medium text-[#00C853] hover:text-[#00E676] cursor-pointer whitespace-nowrap"
              >
                View all
              </button>
            </div>

            {activeGoals.length === 0 ? (
              <p className="text-sm text-[#737373] py-4">No active goals. Set a target to stay aligned.</p>
            ) : (
              <div className="space-y-4">
                {activeGoals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => openQuickAdd('goal', goal.id)}
                    className="w-full text-left space-y-2 hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-white truncate">{goal.title}</span>
                      <span className="font-mono text-xs text-[#00C853] tabular-nums shrink-0">{goal.progress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#00C853] transition-all duration-300"
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#737373]">
                      {goal.category} · Due {formatReadableDate(goal.deadline)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Alarms / Reminders */}
          <div className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlarmClock className="w-4 h-4 text-[#00C853]" />
                <h2 className="text-base font-semibold text-white">Upcoming Reminders</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGoalsSubTab('alarms');
                  setActiveTab('goals');
                }}
                className="text-xs font-medium text-[#00C853] hover:text-[#00E676] cursor-pointer whitespace-nowrap"
              >
                Alarms
              </button>
            </div>

            {upcomingAlarms.length === 0 ? (
              <p className="text-sm text-[#737373] py-4">No alarms configured yet.</p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {upcomingAlarms.map(({ alarm, next }) => (
                  <li key={alarm.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-mono text-base font-semibold text-white tabular-nums">
                        {formatTime12h(alarm.time)}
                      </p>
                      <p className="text-xs text-[#A3A3A3] truncate">
                        {alarm.title} · {next || formatAlarmDays(alarm.days)}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={alarm.enabled}
                      aria-label={`Toggle alarm ${alarm.title}`}
                      onClick={() => toggleAlarm(alarm.id)}
                      className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 flex items-center ${
                        alarm.enabled ? 'bg-[#00C853] justify-end' : 'bg-white/15 justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Quick Shortcut Row to Notes & Habits */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => {
            setProgressSubTab('habits');
            setActiveTab('progress');
          }}
          className="text-left bg-[#171717] hover:bg-[#1E1E1E] rounded-2xl p-5 border border-white/[0.06] flex items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-[#00C853]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">Habit Tracker</p>
              <p className="text-xs text-[#A3A3A3] truncate">
                {data.habits.filter((h) => h.completedDates.includes(today)).length} of {data.habits.length} completed today
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#737373] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => {
            setProgressSubTab('notes');
            setActiveTab('progress');
          }}
          className="text-left bg-[#171717] hover:bg-[#1E1E1E] rounded-2xl p-5 border border-white/[0.06] flex items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0">
              <NotebookPen className="w-5 h-5 text-[#00C853]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">Pinned Notes</p>
              <p className="text-xs text-[#A3A3A3] truncate">
                {data.notes.filter((n) => n.pinned).length} pinned · {data.notes.length} total notes
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#737373] shrink-0" />
        </button>
      </section>
    </div>
  );
};
