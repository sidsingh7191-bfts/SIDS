import { AlarmSound } from '../types/planner';

let audioCtx: AudioContext | null = null;
let alarmLoopInterval: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(freq: number, startTime: number, duration: number, type: OscillatorType = 'sine', volume = 0.16) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playAlarmBurst(sound: AlarmSound) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (sound === 'pulse') {
    playTone(880, now, 0.18, 'triangle', 0.18);
    playTone(880, now + 0.25, 0.18, 'triangle', 0.18);
    playTone(1174.66, now + 0.5, 0.28, 'triangle', 0.18);
  } else if (sound === 'chime') {
    playTone(523.25, now, 0.5, 'sine', 0.16);
    playTone(659.25, now + 0.18, 0.5, 'sine', 0.16);
    playTone(783.99, now + 0.36, 0.7, 'sine', 0.16);
  } else if (sound === 'bell') {
    playTone(1046.5, now, 0.65, 'sine', 0.15);
    playTone(1567.98, now, 0.45, 'sine', 0.08);
    playTone(1046.5, now + 0.45, 0.65, 'sine', 0.15);
  } else {
    playTone(620, now, 0.15, 'square', 0.09);
    playTone(930, now + 0.18, 0.15, 'square', 0.09);
    playTone(620, now + 0.36, 0.15, 'square', 0.09);
    playTone(930, now + 0.54, 0.15, 'square', 0.09);
  }
}

export function startAlarmLoop(sound: AlarmSound) {
  stopAlarmLoop();
  playAlarmBurst(sound);
  alarmLoopInterval = window.setInterval(() => {
    playAlarmBurst(sound);
  }, 1800);
}

export function stopAlarmLoop() {
  if (alarmLoopInterval !== null) {
    window.clearInterval(alarmLoopInterval);
    alarmLoopInterval = null;
  }
}

export function playFocusCompleteChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(587.33, now, 0.45, 'sine', 0.15);
  playTone(880, now + 0.22, 0.65, 'sine', 0.16);
  playTone(1174.66, now + 0.44, 0.9, 'sine', 0.14);
}
