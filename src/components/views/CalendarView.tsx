import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
  Target,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { CalendarViewMode } from '../../types/planner';
import {
  addDays,
  formatReadableDate,
  formatTime12h,
  getMonthGrid,
  getWeekDates,
  parseLocalDate,
  toLocalDateKey,
} from '../../utils/dates';

export const CalendarView: React.FC = () => {
  const { data, selectedDate, setSelectedDate, openQuickAdd, toggleTask } = usePlanner();
  const [mode, setMode] = useState<CalendarViewMode>('month');

  const today = toLocalDateKey();
  const selObj = parseLocalDate(selectedDate);
  const weekStartsMonday = data.settings.weekStartsOnMonday;

  const monthCells = useMemo(
    () => getMonthGrid(selObj.getFullYear(), selObj.getMonth(), weekStartsMonday),
    [selObj, weekStartsMonday]
  );

  const weekDates = useMemo(
    () => getWeekDates(selectedDate, weekStartsMonday),
    [selectedDate, weekStartsMonday]
  );

  const dayHeaders = weekStartsMonday
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof data.tasks>();
    for (const t of data.tasks) {
      const list = map.get(t.dueDate) || [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [data.tasks]);

  const goalsByDate = useMemo(() => {
    const map = new Map<string, typeof data.goals>();
    for (const g of data.goals) {
      const list = map.get(g.deadline) || [];
      list.push(g);
      map.set(g.deadline, list);
    }
    return map;
  }, [data.goals]);

  const selectedTasks = useMemo(
    () =>
      (tasksByDate.get(selectedDate) || []).sort(
        (a, b) => Number(a.completed) - Number(b.completed) || (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99')
      ),
    [tasksByDate, selectedDate]
  );

  const selectedGoals = goalsByDate.get(selectedDate) || [];
  const selectedDayOfWeek = selObj.getDay();
  const selectedAlarms = useMemo(
    () =>
      data.alarms
        .filter((a) => a.enabled && (a.days.length === 0 || a.days.includes(selectedDayOfWeek)))
        .sort((a, b) => a.time.localeCompare(b.time)),
    [data.alarms, selectedDayOfWeek]
  );

  const shiftPeriod = (dir: -1 | 1) => {
    if (mode === 'day') {
      setSelectedDate(addDays(selectedDate, dir));
    } else if (mode === 'week') {
      setSelectedDate(addDays(selectedDate, dir * 7));
    } else {
      const next = new Date(selObj.getFullYear(), selObj.getMonth() + dir, 1);
      setSelectedDate(toLocalDateKey(next));
    }
  };

  const headingLabel =
    mode === 'month'
      ? selObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : mode === 'week'
      ? `${parseLocalDate(weekDates[0]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${parseLocalDate(weekDates[6]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      : selObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Calendar</h1>
          <p className="text-sm text-[#A3A3A3] mt-1">
            Inspect daily, weekly, and monthly schedules with tasks, goals, and alarms.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openQuickAdd('task', null, selectedDate)}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Add for {formatReadableDate(selectedDate)}
        </button>
      </div>

      {/* Controls row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftPeriod(-1)}
            aria-label="Previous"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#171717] hover:bg-[#222222] text-white border border-white/[0.06] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base sm:text-lg font-semibold text-white min-w-[160px] text-center">
            {headingLabel}
          </h2>
          <button
            type="button"
            onClick={() => shiftPeriod(1)}
            aria-label="Next"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#171717] hover:bg-[#222222] text-white border border-white/[0.06] cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#171717] hover:bg-[#222222] text-xs font-medium text-[#00C853] border border-white/[0.06] cursor-pointer ml-1"
          >
            Today
          </button>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#171717] border border-white/[0.06] self-start sm:self-auto">
          {(['day', 'week', 'month'] as CalendarViewMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`min-h-[36px] px-4 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                mode === m ? 'bg-[#00C853] text-[#080808]' : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {mode === 'month' && (
          <div className="lg:col-span-7 bg-[#171717] rounded-3xl p-4 sm:p-6 border border-white/[0.06]">
            <div className="grid grid-cols-7 gap-1 mb-2">
              {dayHeaders.map((d) => (
                <div key={d} className="text-center text-xs font-medium text-[#737373] py-2">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {monthCells.map(({ dateKey, inMonth }) => {
                const isSelected = dateKey === selectedDate;
                const isToday = dateKey === today;
                const dayTasks = tasksByDate.get(dateKey) || [];
                const dayGoals = goalsByDate.get(dateKey) || [];
                const dayNum = Number(dateKey.split('-')[2]);
                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => setSelectedDate(dateKey)}
                    className={`min-h-[54px] sm:min-h-[64px] rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#00C853] text-[#080808] font-semibold'
                        : isToday
                        ? 'bg-white/[0.08] text-white font-semibold'
                        : inMonth
                        ? 'hover:bg-white/[0.05] text-white'
                        : 'text-[#525252] hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="font-mono text-sm tabular-nums">{dayNum}</span>
                    <div className="flex items-center gap-1 h-1.5">
                      {dayTasks.length > 0 && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-[#080808]' : 'bg-[#00C853]'
                          }`}
                        />
                      )}
                      {dayGoals.length > 0 && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-[#080808]/60' : 'bg-white/70'
                          }`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'week' && (
          <div className="lg:col-span-7 bg-[#171717] rounded-3xl p-4 sm:p-6 border border-white/[0.06] space-y-3">
            <div className="grid grid-cols-7 gap-2">
              {weekDates.map((dk, idx) => {
                const isSelected = dk === selectedDate;
                const isToday = dk === today;
                const cnt = (tasksByDate.get(dk) || []).length;
                return (
                  <button
                    key={dk}
                    type="button"
                    onClick={() => setSelectedDate(dk)}
                    className={`min-h-[82px] rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#00C853] text-[#080808]'
                        : isToday
                        ? 'bg-white/[0.08] text-white'
                        : 'bg-[#080808] text-[#A3A3A3] hover:text-white'
                    }`}
                  >
                    <span className="text-[11px] font-medium">{dayHeaders[idx]}</span>
                    <span className="font-mono text-lg font-semibold tabular-nums">
                      {Number(dk.split('-')[2])}
                    </span>
                    <span className={`text-[10px] font-mono tabular-nums ${isSelected ? 'text-[#080808]/80' : 'text-[#737373]'}`}>
                      {cnt} {cnt === 1 ? 'task' : 'tasks'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-white/[0.06] space-y-2">
              {weekDates.map((dk) => {
                const list = tasksByDate.get(dk) || [];
                if (list.length === 0) return null;
                return (
                  <div key={dk} className="flex items-start gap-3 py-2">
                    <span className="w-20 text-xs font-medium text-[#A3A3A3] pt-0.5 shrink-0">
                      {formatReadableDate(dk)}
                    </span>
                    <div className="flex-1 space-y-1.5">
                      {list.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedDate(dk)}
                          className="w-full text-left flex items-center justify-between gap-2 text-sm text-white hover:text-[#00C853] transition-colors cursor-pointer"
                        >
                          <span className={t.completed ? 'line-through text-[#737373]' : ''}>{t.title}</span>
                          {t.dueTime && (
                            <span className="font-mono text-xs text-[#737373] tabular-nums shrink-0">
                              {formatTime12h(t.dueTime)}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Selected Date Agenda Panel */}
        <div className={`${mode === 'day' ? 'lg:col-span-12' : 'lg:col-span-5'} space-y-5`}>
          <div className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {formatReadableDate(selectedDate)}
                </h3>
                <p className="text-xs text-[#737373] font-mono tabular-nums mt-0.5">{selectedDate}</p>
              </div>
              <span className="text-xs text-[#A3A3A3] font-mono tabular-nums">
                {selectedTasks.filter((t) => t.completed).length}/{selectedTasks.length} done
              </span>
            </div>

            {selectedTasks.length === 0 ? (
              <p className="text-sm text-[#737373] py-6 text-center">No tasks scheduled for this day.</p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {selectedTasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      className="min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center cursor-pointer"
                      aria-label={`Toggle ${task.title}`}
                    >
                      {task.completed ? (
                        <span className="w-5 h-5 rounded-full bg-[#00C853] flex items-center justify-center">
                          <Check className="w-3 h-3 text-[#080808] stroke-[3]" />
                        </span>
                      ) : (
                        <Circle className="w-5 h-5 text-[#737373]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickAdd('task', task.id)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <p className={`text-sm font-medium truncate ${task.completed ? 'line-through text-[#737373]' : 'text-white'}`}>
                        {task.title}
                      </p>
                      <p className="text-xs text-[#737373] mt-0.5">
                        {task.category} · {task.priority}
                        {task.dueTime ? ` · ${formatTime12h(task.dueTime)}` : ''}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {selectedGoals.length > 0 && (
              <div className="mt-5 pt-4 border-t border-white/[0.06] space-y-2.5">
                <p className="text-xs font-medium text-[#A3A3A3] flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#00C853]" />
                  Goal Deadlines
                </p>
                {selectedGoals.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => openQuickAdd('goal', g.id)}
                    className="w-full text-left flex items-center justify-between text-sm text-white hover:text-[#00C853] cursor-pointer"
                  >
                    <span className="truncate">{g.title}</span>
                    <span className="font-mono text-xs text-[#00C853] tabular-nums">{g.progress}%</span>
                  </button>
                ))}
              </div>
            )}

            {selectedAlarms.length > 0 && (
              <div className="mt-5 pt-4 border-t border-white/[0.06] space-y-2.5">
                <p className="text-xs font-medium text-[#A3A3A3] flex items-center gap-1.5">
                  <AlarmClock className="w-3.5 h-3.5 text-[#00C853]" />
                  Active Alarms
                </p>
                {selectedAlarms.map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-sm">
                    <span className="text-white truncate">{a.title}</span>
                    <span className="font-mono text-xs text-[#A3A3A3] tabular-nums shrink-0">
                      {formatTime12h(a.time)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
