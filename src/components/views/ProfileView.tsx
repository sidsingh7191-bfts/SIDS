import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  RotateCcw,
  Smartphone,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { AlarmSound } from '../../types/planner';
import { playAlarmBurst } from '../../utils/audio';
import {
  getNotificationPermission,
  requestNotificationPermission,
  useOnlineStatus,
  usePWAInstall,
} from '../../utils/pwa';
import { BrandLogo } from '../BrandLogo';

const DEFAULT_AVATAR = '/src/assets/images/profile_avatar_1798273734887.jpg';

export const ProfileView: React.FC = () => {
  const {
    data,
    updateProfile,
    updateSettings,
    exportBackup,
    importBackup,
    resetToDemoData,
    clearAllData,
    showToast,
  } = usePlanner();

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [name, setName] = useState(data.profile.name);
  const [role, setRole] = useState(data.profile.role);
  const [tagline, setTagline] = useState(data.profile.tagline);
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name: name.trim() || 'Sid', role: role.trim(), tagline: tagline.trim() });
  };

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      showToast('Please choose an image smaller than 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ customLogoUrl: reader.result });
        showToast('Custom SIDS logo applied.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm === 'granted') {
      updateSettings({ notificationsEnabled: true });
      showToast('Notifications enabled');
    } else if (perm === 'denied') {
      showToast('Notifications blocked by browser settings');
    }
  };

  const handleDownloadBackup = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sids-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup file downloaded');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const res = importBackup(reader.result);
        if (!res.ok) showToast(res.error || 'Import failed');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Profile & Settings</h1>
        <p className="text-sm text-[#A3A3A3] mt-1">
          Personalize your SIDS planner, apply your exact app logo, manage alarms, and back up your data.
        </p>
      </div>

      {/* Profile Header + Editable Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] space-y-5"
      >
        <div className="flex items-center gap-4">
          {!avatarFailed ? (
            <img
              src={DEFAULT_AVATAR}
              alt="Profile portrait"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-16 h-16 rounded-2xl object-cover shrink-0 bg-[#080808]"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-[#00C853] text-[#080808] flex items-center justify-center text-2xl font-bold shrink-0">
              {(data.profile.name || 'S')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-white truncate">{data.profile.name}</h2>
            <p className="text-sm text-[#A3A3A3] truncate">{data.profile.tagline}</p>
            <p className="text-xs text-[#737373] mt-0.5">
              {isOnline ? 'Offline cache ready' : 'Working offline'} · Local permanent storage
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="space-y-1.5">
            <span className="text-xs text-[#A3A3A3]">Display Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs text-[#A3A3A3]">Role / Focus</span>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
            />
          </label>
          <label className="space-y-1.5 sm:col-span-2">
            <span className="text-xs text-[#A3A3A3]">Tagline</span>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full min-h-[44px] px-4 rounded-xl bg-[#080808] text-sm text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-semibold transition-colors cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Official SIDS Logo Selector */}
      <section className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <BrandLogo size={56} rounded="rounded-2xl" />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white">Official SIDS Logo</h2>
            <p className="text-xs text-[#A3A3A3] mt-0.5 leading-relaxed">
              Your official SIDS logo is applied unchanged across the app and home screen icon.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadLogo}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-[#00C853]" />
            Upload Logo
          </button>
          {data.profile.customLogoUrl && (
            <button
              type="button"
              onClick={() => updateProfile({ customLogoUrl: undefined })}
              className="min-h-[44px] px-3 rounded-xl text-xs text-[#A3A3A3] hover:text-white hover:bg-white/[0.06] cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </section>

      {/* Install App (PWA) */}
      {!isInstalled && (
        <section className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#00C853]/15 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-[#00C853]" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-white">Install SIDS on Your Device</h2>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                Add SIDS to your Android home screen for full-screen standalone launch and offline use.
              </p>
            </div>
          </div>
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="min-h-[44px] px-5 rounded-xl bg-[#00C853] hover:bg-[#00E676] text-[#080808] text-sm font-semibold shrink-0 cursor-pointer whitespace-nowrap"
            >
              Install App
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white shrink-0 cursor-pointer whitespace-nowrap"
            >
              How to Install
            </button>
          ) : (
            <span className="text-xs text-[#737373] shrink-0">
              Use browser menu → Add to Home screen
            </span>
          )}
        </section>
      )}

      {/* Notifications & Alarm Preferences */}
      <section className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] space-y-5">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#00C853]" />
          <h2 className="text-base font-semibold text-white">Notifications & Alarms</h2>
        </div>

        <div className="divide-y divide-white/[0.06]">
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Browser Notifications</p>
              <p className="text-xs text-[#737373]">
                Permission status: {notifPerm === 'unsupported' ? 'Not supported in this view' : notifPerm}
              </p>
            </div>
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="min-h-[40px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white cursor-pointer shrink-0"
            >
              {notifPerm === 'granted' ? 'Enabled' : 'Enable'}
            </button>
          </div>

          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-white">Default Alarm Tone</p>
              <p className="text-xs text-[#737373]">Used when creating new alarms</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={data.settings.defaultAlarmSound}
                onChange={(e) => updateSettings({ defaultAlarmSound: e.target.value as AlarmSound })}
                className="min-h-[40px] px-3 rounded-xl bg-[#080808] text-xs text-white border border-white/[0.08] focus:outline-none focus:border-[#00C853]"
              >
                <option value="pulse">Pulse</option>
                <option value="chime">Dawn Chime</option>
                <option value="bell">Focus Bell</option>
                <option value="radar">Radar</option>
              </select>
              <button
                type="button"
                onClick={() => playAlarmBurst(data.settings.defaultAlarmSound)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-[#00C853] cursor-pointer"
                aria-label="Preview alarm tone"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Pomodoro Completion Chime</p>
              <p className="text-xs text-[#737373]">Play a chime when focus or break ends</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={data.settings.pomodoroSoundEnabled}
              onClick={() => updateSettings({ pomodoroSoundEnabled: !data.settings.pomodoroSoundEnabled })}
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 flex items-center ${
                data.settings.pomodoroSoundEnabled ? 'bg-[#00C853] justify-end' : 'bg-white/15 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white block" />
            </button>
          </div>

          <div className="py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white">Start Week on Monday</p>
              <p className="text-xs text-[#737373]">Calendar grid alignment</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={data.settings.weekStartsOnMonday}
              onClick={() => updateSettings({ weekStartsOnMonday: !data.settings.weekStartsOnMonday })}
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer shrink-0 flex items-center ${
                data.settings.weekStartsOnMonday ? 'bg-[#00C853] justify-end' : 'bg-white/15 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white block" />
            </button>
          </div>
        </div>
      </section>

      {/* Data Backup & Restore */}
      <section className="bg-[#171717] rounded-3xl p-6 border border-white/[0.06] space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Data Backup & Storage</h2>
          <p className="text-xs text-[#A3A3A3] mt-0.5">
            All data is stored permanently in local browser storage on this device. Export a JSON snapshot anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#00C853]" />
            Export Backup (JSON)
          </button>

          <input
            ref={backupInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#00C853]" />
            Restore Backup
          </button>

          <button
            type="button"
            onClick={resetToDemoData}
            className="min-h-[44px] px-4 rounded-xl bg-[#080808] hover:bg-white/[0.06] text-xs font-medium text-[#A3A3A3] hover:text-white border border-white/[0.08] inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Load Starter Data
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[44px] px-4 rounded-xl bg-[#080808] hover:bg-red-500/10 text-xs font-medium text-red-400 border border-white/[0.08] inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All Items
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearAllData();
                  setConfirmClear(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] px-3 rounded-xl text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-[#171717] rounded-3xl p-6 border border-white/[0.1] space-y-4">
            <h3 className="text-lg font-semibold text-white">Install on iPhone / iPad</h3>
            <p className="text-sm text-[#A3A3A3] leading-relaxed">
              1. Tap the Share button in Safari.<br />
              2. Scroll down and select Add to Home Screen.<br />
              3. Launch SIDS as a full-screen offline app.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#00C853] text-[#080808] text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
