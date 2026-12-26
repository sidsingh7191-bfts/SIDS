import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  BellRing,
  Check,
  Circle,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  Volume2,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { GoalsSubTab, Priority, TaskCategory } from '../../types/planner';
import {
  formatAlarmDays,
  formatReadableDate,
  formatTime12h,
  getNextAlarmOccurrence,
} from '../../utils/dates';
import { playAlarmBurst } from '../../utils/audio';

const CATEGORIES: Array<TaskCategory | 'All'> = ['All', 'Work', 'Personal', 'Health', 'Study', 'Finance', 'Other'];
const PRIORITIES: Array<Priority | 'all'> = ['all', 'high', 'medium', 'low'];

export const GoalsView: React.FC = () => {
  const {
    data,
    goalsSubTab,
    setGoalsSubTab,
    openQuickAdd,
    toggleTask,
    deleteTask,
    updateGoal,
    deleteGoal,
    toggleAlarm,
    deleteAlarm,
    triggerAlarmTest,
  } = usePlanner();

  const [taskSearch, setTaskSearch] = useState('');
  const [taskStatus, setTaskStatus] = useState<'all' | 'pending' | 'completed'>('all');
  const [taskCategory, setTaskCategory] = useState<TaskCategory | 'All'>('All');
  const [taskPriority, setTaskPriority] = useState<Priority | 'all'>('all');
  const [goalFilter, setGoalFilter] = useState<'all' | 'active' | 'completed'>('all');

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return data.tasks
      .filter((t) => {
        if (taskStatus === 'pending' && t.completed) return false;
        if (taskStatus === 'completed' && !t.completed) return false;
        if (taskCategory !== 'All' && t.category !== taskCategory) return false;
        if (taskPriority !== 'all' && t.priority !== taskPriority) return false;
        if (q && !t.title.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate));
  }, [data.tasks, taskSearch, taskStatus, taskCategory, taskPriority]);

  const filteredGoals = useMemo(() => {
    return data.goals
      .filter((g) => {
        if (goalFilter === 'active' && g.completed) return false;
        if (goalFilter === 'completed' && !g.completed) return false;
        return true;
      })
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.deadline.localeCompare(b.deadline));
  }, [data.goals, goalFilter]);

  const sortedAlarms = useMemo(
    () => [...data.alarms].sort((a, b) => a.time.localeCompare(b.time)),
    [data.alarms]
  );

  const subTabs: { id: GoalsSubTab; label: string; count: number }[] = [
    { id: 'goals', label: 'Goals', count: data.goals.length },
    { id: 'tasks', label: 'Tasks', count: data.tasks.length },
    { id: 'alarms', label: 'Smart Alarms', count: data.alarms.length },
  ];

  const primaryActionLabel =
    goalsSubTab === 'goals' ? 'New Goal' : goalsSubTab === 'tasks' ? 'New Task' : 'New Alarm';
  const primaryActionEntity =
    goalsSubTab === 'goals' ? 'goal' : goalsSubTab === 'tasks' ? 'task' : 'alarm';

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header & Sub-tab Segmented Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Goals & Planning</h1>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Manage long-term goals, daily tasks, and smart scheduled alarms.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickAdd(primaryActionEntity)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          {primaryActionLabel}
        </button>
      </div>

      {/* Clean segmented navigation */}
      <div className="inline-flex p-1 rounded-2xl bg-[#171717] border border-white/[0.06] w-full sm:w-auto">
        {subTabs.map((tab) => {
          const active = goalsSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGoalsSubTab(tab.id)}
              className={`flex-1 sm:flex-initial min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active ? 'bg-[#00C853] text-[#080808]' : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              {tab.label}
              <span className={`ml-1.5 font-mono text-xs tabular-nums ${active ? 'text-[#080808]/80' : 'text-[#737373]'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* GOALS TAB */}
      {goalsSubTab === 'goals' && (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            {(['all', 'active', 'completed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setGoalFilter(status)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                  goalFilter === status
                    ? 'bg-white text-[#080808]'
                    : 'bg-[#171717] text-[#A3A3A3] hover:text-white border border-white/[0.06]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredGoals.length === 0 ? (
            <div className="bg-[#171717] rounded-3xl p-10 text-center border border-white/[0.06]">
              <Target className="w-8 h-8 text-[#737373] mx-auto mb-3" />
              <p className="text-sm font-medium text-white">No goals match this filter</p>
              <button
                type="button"
                onClick={() => openQuickAdd('goal')}
                className="mt-4 min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm text-white cursor-pointer"
              >
                Add a goal
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGoals.map((goal) => (
                <article
                  key={goal.id}
                  className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#737373]">
                          {goal.category} · {goal.priority[0].toUpperCase() + goal.priority.slice(1)} priority · Due {formatReadableDate(goal.deadline)}
                        </p>
                        <h3 className={`text-base font-semibold mt-1 ${goal.completed ? 'line-through text-[#737373]' : 'text-white'}`}>
                          {goal.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateGoal(goal.id, { completed: !goal.completed, progress: goal.completed ? 50 : 100 })}
                        aria-label={goal.completed ? 'Reopen goal' : 'Complete goal'}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-white/[0.06] cursor-pointer shrink-0"
                      >
                        {goal.completed ? (
                          <span className="w-6 h-6 rounded-full bg-[#00C853] flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 text-[#080808] stroke-[3]" />
                          </span>
                        ) : (
                          <Circle className="w-6 h-6 text-[#737373]" />
                        )}
                      </button>
                    </div>
                    {goal.description && (
                      <p className="text-sm text-[#A3A3A3] leading-relaxed">{goal.description}</p>
                    )}
                  </div>

                  <div className="space-y-3 pt-3 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#A3A3A3]">Completion progress</span>
                      <span className="font-mono font-semibold text-[#00C853] tabular-nums">{goal.progress}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={goal.progress}
                      onChange={(e) => updateGoal(goal.id, { progress: Number(e.target.value) })}
                      aria-label={`Progress for ${goal.title}`}
                      className="w-full accent-[#00C853] cursor-pointer h-1.5 bg-white/10 rounded-full"
                    />
                    <div className="flex items-center justify-end gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => openQuickAdd('goal', goal.id)}
                        className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs text-[#A3A3A3] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGoal(goal.id)}
                        className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs text-[#A3A3A3] hover:text-red-400 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TASKS TAB */}
      {goalsSubTab === 'tasks' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-[#171717] rounded-2xl p-4 border border-white/[0.06] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                placeholder="Search tasks by title or notes..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#080808] text-sm text-white placeholder:text-[#737373] border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'pending', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTaskStatus(st)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                    taskStatus === st
                      ? 'bg-[#00C853] text-[#080808]'
                      : 'bg-[#080808] text-[#A3A3A3] hover:text-white border border-white/[0.08]'
                  }`}
                >
                  {st}
                </button>
              ))}

              <select
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value as TaskCategory | 'All')}
                aria-label="Filter by category"
                className="min-h-[36px] px-3 rounded-lg bg-[#080808] text-xs text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All categories' : c}
                  </option>
                ))}
              </select>

              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as Priority | 'all')}
                aria-label="Filter by priority"
                className="min-h-[36px] px-3 rounded-lg bg-[#080808] text-xs text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p === 'all' ? 'All priorities' : `${p[0].toUpperCase() + p.slice(1)} priority`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Task List */}
          <div className="bg-[#171717] rounded-3xl border border-white/[0.06] overflow-hidden">
            {filteredTasks.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-white">No tasks found</p>
                <p className="text-xs text-[#737373] mt-1">Adjust your filters or add a new task.</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {filteredTasks.map((task) => (
                  <li key={task.id} className="flex items-start sm:items-center gap-3 px-4 sm:px-5 py-4 hover:bg-white/[0.02] transition-colors">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      aria-label={task.completed ? `Mark ${task.title} pending` : `Mark ${task.title} complete`}
                      className="min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-xl hover:bg-white/[0.05] cursor-pointer shrink-0"
                    >
                      {task.completed ? (
                        <span className="w-6 h-6 rounded-full bg-[#00C853] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-[#080808] stroke-[3]" />
                        </span>
                      ) : (
                        <Circle className="w-6 h-6 text-[#737373]" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${task.completed ? 'line-through text-[#737373]' : 'text-white'}`}>
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-[#737373] mt-0.5 line-clamp-1">{task.description}</p>
                      )}
                      <p className="text-xs text-[#A3A3A3] mt-1">
                        {task.category} · {task.priority[0].toUpperCase() + task.priority.slice(1)} priority · {formatReadableDate(task.dueDate)}
                        {task.dueTime && <span className="font-mono tabular-nums"> at {formatTime12h(task.dueTime)}</span>}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openQuickAdd('task', task.id)}
                        aria-label={`Edit ${task.title}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#A3A3A3] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[#A3A3A3] hover:text-red-400 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* SMART ALARMS TAB */}
      {goalsSubTab === 'alarms' && (
        <div className="space-y-4">
          <div className="bg-[#171717] rounded-2xl px-5 py-4 border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-[#A3A3A3] leading-relaxed">
              Alarms use real-time scheduling with Web Audio sound and browser notifications while SIDS is open or running in the background.
            </p>
            <button
              type="button"
              onClick={() => playAlarmBurst(data.settings.defaultAlarmSound)}
              className="min-h-[38px] inline-flex items-center gap-2 px-3.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-xs font-medium text-white shrink-0 whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#00C853]" />
              Preview tone
            </button>
          </div>

          {sortedAlarms.length === 0 ? (
            <div className="bg-[#171717] rounded-3xl p-10 text-center border border-white/[0.06]">
              <AlarmClock className="w-8 h-8 text-[#737373] mx-auto mb-3" />
              <p className="text-sm font-medium text-white">No alarms scheduled</p>
              <button
                type="button"
                onClick={() => openQuickAdd('alarm')}
                className="mt-4 min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm text-white cursor-pointer"
              >
                Create smart alarm
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sortedAlarms.map((alarm) => {
                const next = getNextAlarmOccurrence(alarm.time, alarm.days, alarm.enabled);
                return (
                  <article
                    key={alarm.id}
                    className={`bg-[#171717] rounded-3xl p-6 border border-white/[0.06] flex flex-col justify-between gap-4 transition-opacity ${
                      alarm.enabled ? 'opacity-100' : 'opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-3xl font-semibold text-white tabular-nums tracking-tight">
                          {formatTime12h(alarm.time)}
                        </p>
                        <h3 className="text-sm font-semibold text-white mt-1.5 truncate">{alarm.title}</h3>
                        <p className="text-xs text-[#A3A3A3] mt-1">
                          {formatAlarmDays(alarm.days)} · Tone: {alarm.sound} · Snooze {alarm.snoozeMinutes}m
                        </p>
                        {next && (
                          <p className="text-xs text-[#00C853] font-mono tabular-nums mt-1">Next: {next}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={alarm.enabled}
                        aria-label={`Toggle alarm ${alarm.title}`}
                        onClick={() => toggleAlarm(alarm.id)}
                        className={`w-13 h-8 rounded-full p-1 transition-colors cursor-pointer shrink-0 flex items-center ${
                          alarm.enabled ? 'bg-[#00C853] justify-end' : 'bg-white/15 justify-start'
                        }`}
                      >
                        <span className="w-6 h-6 rounded-full bg-white shadow-sm block" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => triggerAlarmTest(alarm)}
                        className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-white cursor-pointer"
                      >
                        <BellRing className="w-3.5 h-3.5 text-[#00C853]" />
                        Test Ring
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openQuickAdd('alarm', alarm.id)}
                          className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs text-[#A3A3A3] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAlarm(alarm.id)}
                          className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs text-[#A3A3A3] hover:text-red-400 hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
