import React, { useEffect, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { AlarmSound, Priority, QuickAddEntity, TaskCategory } from '../types/planner';
import { playAlarmBurst } from '../utils/audio';
import { toLocalDateKey } from '../utils/dates';

const CATEGORIES: TaskCategory[] = ['Work', 'Personal', 'Health', 'Study', 'Finance', 'Other'];
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const QuickAddModal: React.FC = () => {
  const {
    data,
    quickAdd,
    closeQuickAdd,
    addTask,
    updateTask,
    addGoal,
    updateGoal,
    addAlarm,
    updateAlarm,
    addHabit,
    updateHabit,
    addNote,
    updateNote,
  } = usePlanner();

  const [entity, setEntity] = useState<QuickAddEntity>('task');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Work');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState(toLocalDateKey());
  const [dueTime, setDueTime] = useState('');
  const [goalId, setGoalId] = useState('');
  const [goalProgress, setGoalProgress] = useState(0);
  const [alarmTime, setAlarmTime] = useState('07:30');
  const [alarmDays, setAlarmDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [alarmSound, setAlarmSound] = useState<AlarmSound>(data.settings.defaultAlarmSound);
  const [snoozeMinutes, setSnoozeMinutes] = useState<number>(data.settings.defaultSnoozeMinutes);
  const [targetPerWeek, setTargetPerWeek] = useState(5);
  const [noteCategory, setNoteCategory] = useState('General');
  const [notePinned, setNotePinned] = useState(false);

  const isEditing = Boolean(quickAdd.editingId);

  useEffect(() => {
    if (!quickAdd.open) return;
    setEntity(quickAdd.entity);
    const today = quickAdd.defaultDate || toLocalDateKey();

    if (quickAdd.editingId) {
      if (quickAdd.entity === 'task') {
        const existing = data.tasks.find((t) => t.id === quickAdd.editingId);
        if (existing) {
          setTitle(existing.title);
          setDescription(existing.description);
          setCategory(existing.category);
          setPriority(existing.priority);
          setDueDate(existing.dueDate);
          setDueTime(existing.dueTime || '');
          setGoalId(existing.goalId || '');
          return;
        }
      }
      if (quickAdd.entity === 'goal') {
        const existing = data.goals.find((g) => g.id === quickAdd.editingId);
        if (existing) {
          setTitle(existing.title);
          setDescription(existing.description);
          setCategory(existing.category);
          setPriority(existing.priority);
          setDueDate(existing.deadline);
          setGoalProgress(existing.progress);
          return;
        }
      }
      if (quickAdd.entity === 'alarm') {
        const existing = data.alarms.find((a) => a.id === quickAdd.editingId);
        if (existing) {
          setTitle(existing.title);
          setAlarmTime(existing.time);
          setAlarmDays(existing.days);
          setAlarmSound(existing.sound);
          setSnoozeMinutes(existing.snoozeMinutes);
          return;
        }
      }
      if (quickAdd.entity === 'habit') {
        const existing = data.habits.find((h) => h.id === quickAdd.editingId);
        if (existing) {
          setTitle(existing.title);
          setCategory(existing.category);
          setTargetPerWeek(existing.targetPerWeek);
          return;
        }
      }
      if (quickAdd.entity === 'note') {
        const existing = data.notes.find((n) => n.id === quickAdd.editingId);
        if (existing) {
          setTitle(existing.title);
          setDescription(existing.content);
          setNoteCategory(existing.category);
          setNotePinned(existing.pinned);
          return;
        }
      }
    }

    // Fresh defaults
    setTitle('');
    setDescription('');
    setCategory('Work');
    setPriority('medium');
    setDueDate(today);
    setDueTime('');
    setGoalId('');
    setGoalProgress(0);
    setAlarmTime('07:30');
    setAlarmDays([1, 2, 3, 4, 5]);
    setAlarmSound(data.settings.defaultAlarmSound);
    setSnoozeMinutes(data.settings.defaultSnoozeMinutes);
    setTargetPerWeek(5);
    setNoteCategory('General');
    setNotePinned(false);
  }, [quickAdd, data]);

  if (!quickAdd.open) return null;

  const toggleDay = (d: number) => {
    setAlarmDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    if (entity === 'task') {
      const payload = {
        title: trimmed,
        description: description.trim(),
        category,
        priority,
        dueDate,
        dueTime: dueTime || undefined,
        goalId: goalId || undefined,
      };
      if (quickAdd.editingId) updateTask(quickAdd.editingId, payload);
      else addTask(payload);
    } else if (entity === 'goal') {
      const payload = {
        title: trimmed,
        description: description.trim(),
        category,
        priority,
        deadline: dueDate,
        progress: goalProgress,
      };
      if (quickAdd.editingId) updateGoal(quickAdd.editingId, payload);
      else addGoal(payload);
    } else if (entity === 'alarm') {
      const payload = {
        title: trimmed,
        time: alarmTime,
        days: alarmDays,
        sound: alarmSound,
        snoozeMinutes,
        enabled: true,
      };
      if (quickAdd.editingId) updateAlarm(quickAdd.editingId, payload);
      else addAlarm(payload);
    } else if (entity === 'habit') {
      const payload = { title: trimmed, category, targetPerWeek };
      if (quickAdd.editingId) updateHabit(quickAdd.editingId, payload);
      else addHabit(payload);
    } else if (entity === 'note') {
      const payload = {
        title: trimmed,
        content: description,
        category: noteCategory.trim() || 'General',
        pinned: notePinned,
      };
      if (quickAdd.editingId) updateNote(quickAdd.editingId, payload);
      else addNote(payload);
    }
    closeQuickAdd();
  };

  const entityLabels: Record<QuickAddEntity, string> = {
    task: 'Task',
    goal: 'Goal',
    alarm: 'Alarm',
    habit: 'Habit',
    note: 'Note',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuickAdd();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${isEditing ? 'Edit' : 'New'} ${entityLabels[entity]}`}
    >
      <div className="w-full sm:max-w-lg bg-[#171717] rounded-t-3xl sm:rounded-3xl border border-white/[0.1] max-h-[90vh] flex flex-col animate-sheet-up">
        {/* Grab handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-white/20 mx-auto mt-3" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-white/[0.06]">
          <h2 className="text-lg font-semibold text-white">
            {isEditing ? `Edit ${entityLabels[entity]}` : `New ${entityLabels[entity]}`}
          </h2>
          <button
            type="button"
            onClick={closeQuickAdd}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-[#A3A3A3] hover:text-white hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Entity switcher (only when creating new) */}
        {!isEditing && (
          <div className="px-6 pt-4 flex gap-1.5 overflow-x-auto">
            {(['task', 'goal', 'alarm', 'habit', 'note'] as QuickAddEntity[]).map((ent) => (
              <button
                key={ent}
                type="button"
                onClick={() => setEntity(ent)}
                className={`min-h-[34px] px-3.5 rounded-lg text-xs font-medium capitalize transition-colors shrink-0 cursor-pointer ${
                  entity === ent ? 'bg-[#00C853] text-[#080808]' : 'bg-[#080808] text-[#A3A3A3] hover:text-white'
                }`}
              >
                {ent}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <label className="block space-y-1.5">
            <span className="text-xs text-[#A3A3A3]">
              {entity === 'alarm' ? 'Alarm Label' : 'Title'}
            </span>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                entity === 'task'
                  ? 'e.g., Finish quarterly report'
                  : entity === 'goal'
                  ? 'e.g., Launch mobile MVP'
                  : entity === 'alarm'
                  ? 'e.g., Morning focus block'
                  : entity === 'habit'
                  ? 'e.g., Read 20 pages'
                  : 'e.g., Weekly reflection'
              }
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#080808] text-sm text-white placeholder:text-[#737373] border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
            />
          </label>

          {(entity === 'task' || entity === 'goal' || entity === 'note') && (
            <label className="block space-y-1.5">
              <span className="text-xs text-[#A3A3A3]">
                {entity === 'note' ? 'Content' : 'Description (optional)'}
              </span>
              <textarea
                rows={entity === 'note' ? 5 : 2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={entity === 'note' ? 'Write your thoughts, checklists, or ideas...' : 'Add helpful context...'}
                className="w-full px-4 py-3 rounded-xl bg-[#080808] text-sm text-white placeholder:text-[#737373] border border-white/[0.08] focus:outline-none focus:border-[#00C853] resize-none"
              />
            </label>
          )}

          {(entity === 'task' || entity === 'goal' || entity === 'habit') && (
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="text-xs text-[#A3A3A3]">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TaskCategory)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              {entity === 'habit' ? (
                <label className="space-y-1.5">
                  <span className="text-xs text-[#A3A3A3]">Days per Week</span>
                  <select
                    value={targetPerWeek}
                    onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'day' : 'days'}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="space-y-1.5">
                  <span className="text-xs text-[#A3A3A3]">Priority</span>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </label>
              )}
            </div>
          )}

          {entity === 'task' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="text-xs text-[#A3A3A3]">Due Date</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-xs text-[#A3A3A3]">Time (optional)</span>
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                />
              </label>
            </div>
          )}

          {entity === 'task' && data.goals.length > 0 && (
            <label className="block space-y-1.5">
              <span className="text-xs text-[#A3A3A3]">Link to Goal (optional)</span>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
              >
                <option value="">No linked goal</option>
                {data.goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
          )}

          {entity === 'goal' && (
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs text-[#A3A3A3]">Deadline</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                />
              </label>
              <label className="block space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#A3A3A3]">Progress</span>
                  <span className="font-mono text-[#00C853] tabular-nums">{goalProgress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={goalProgress}
                  onChange={(e) => setGoalProgress(Number(e.target.value))}
                  className="w-full accent-[#00C853] cursor-pointer"
                />
              </label>
            </div>
          )}

          {entity === 'alarm' && (
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs text-[#A3A3A3]">Alarm Time</span>
                <input
                  type="time"
                  required
                  value={alarmTime}
                  onChange={(e) => setAlarmTime(e.target.value)}
                  className="w-full min-h-[54px] px-4 rounded-xl bg-[#080808] font-mono text-2xl font-semibold text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                />
              </label>

              <div className="space-y-2">
                <span className="text-xs text-[#A3A3A3] block">Repeat Days (leave empty for once)</span>
                <div className="grid grid-cols-7 gap-2">
                  {DAY_LABELS.map((lbl, idx) => {
                    const active = alarmDays.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleDay(idx)}
                        className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                          active ? 'bg-[#00C853] text-[#080808]' : 'bg-[#080808] text-[#A3A3A3] border border-white/[0.08]'
                        }`}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="text-xs text-[#A3A3A3]">Sound</span>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={alarmSound}
                      onChange={(e) => setAlarmSound(e.target.value as AlarmSound)}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                    >
                      <option value="pulse">Pulse</option>
                      <option value="chime">Chime</option>
                      <option value="bell">Bell</option>
                      <option value="radar">Radar</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => playAlarmBurst(alarmSound)}
                      aria-label="Preview sound"
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#080808] border border-white/[0.08] text-[#00C853] cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs text-[#A3A3A3]">Snooze</span>
                  <select
                    value={snoozeMinutes}
                    onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                  >
                    {[5, 10, 15, 20].map((m) => (
                      <option key={m} value={m}>
                        {m} minutes
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {entity === 'note' && (
            <div className="flex items-center justify-between gap-4">
              <label className="flex-1 space-y-1.5">
                <span className="text-xs text-[#A3A3A3]">Folder / Label</span>
                <input
                  type="text"
                  value={noteCategory}
                  onChange={(e) => setNoteCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
                />
              </label>
              <label className="flex items-center gap-2 pt-5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={notePinned}
                  onChange={(e) => setNotePinned(e.target.checked)}
                  className="w-4 h-4 accent-[#00C853]"
                />
                <span className="text-sm text-white">Pin note</span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={closeQuickAdd}
              className="min-h-[44px] px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-sm font-medium text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-sm font-semibold text-[#080808] cursor-pointer"
            >
              {isEditing ? 'Save Changes' : `Add ${entityLabels[entity]}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
