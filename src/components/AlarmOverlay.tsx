import React from 'react';
import { AlarmClock, BellOff, Clock } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { formatTime12h } from '../utils/dates';

export const AlarmOverlay: React.FC = () => {
  const { ringingAlarm, snoozeRingingAlarm, dismissRingingAlarm } = usePlanner();
  if (!ringingAlarm) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ringing-alarm-title"
    >
      <div className="w-full max-w-sm bg-[#171717] rounded-3xl p-8 border border-[#00C853]/40 text-center space-y-6 animate-sheet-up">
        <div className="w-20 h-20 rounded-full bg-[#00C853]/15 mx-auto flex items-center justify-center animate-alarm-ring">
          <AlarmClock className="w-10 h-10 text-[#00C853]" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-4xl font-bold text-white tabular-nums tracking-tight">
            {formatTime12h(ringingAlarm.time)}
          </p>
          <h2 id="ringing-alarm-title" className="text-lg font-semibold text-white">
            {ringingAlarm.title || 'Scheduled Alarm'}
          </h2>
          <p className="text-xs text-[#A3A3A3]">
            Tone: {ringingAlarm.sound}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => snoozeRingingAlarm(ringingAlarm.snoozeMinutes || 5)}
            className="min-h-[48px] px-4 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Clock className="w-4 h-4 text-[#00C853]" />
            Snooze {ringingAlarm.snoozeMinutes || 5}m
          </button>
          <button
            type="button"
            onClick={dismissRingingAlarm}
            className="min-h-[48px] px-4 rounded-2xl bg-[#00C853] hover:bg-[#00E676] text-sm font-bold text-[#080808] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <BellOff className="w-4 h-4" />
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
