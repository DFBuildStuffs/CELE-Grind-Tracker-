import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { NotificationService } from '../services/notificationService';
import { ScheduledReminder, StudyShift } from '../types';
import {
  Bell,
  BellRing,
  Clock,
  Check,
  Send,
  Plus,
  Trash2,
  X,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';

interface RemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RemindersModal: React.FC<RemindersModalProps> = ({ isOpen, onClose }) => {
  const {
    reminders,
    toggleReminder,
    addReminder,
    deleteReminder,
    userProfile,
    activeThemeId,
    showToast,
    sendNotification,
    unreadNotificationCount,
    setIsNotificationCenterOpen,
  } = useApp();

  const [permStatus, setPermStatus] = useState<NotificationPermission>(
    NotificationService.getPermissionStatus()
  );

  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('08:00');
  const [newShift, setNewShift] = useState<StudyShift>('Morning Shift');

  useModalDismiss(isOpen, onClose);

  if (!isOpen) return null;

  const isLight = isLightTheme(activeThemeId);

  const handleRequestPermission = async () => {
    const granted = await NotificationService.requestPermission();
    setPermStatus(NotificationService.getPermissionStatus());
    if (granted) {
      showToast('Notifications granted!');
      await sendNotification({
        title: '🎉 Push Notifications Activated',
        body: `Ready to conquer the CELE boards, Engr. ${userProfile.name || 'Future Engineer'}! Alerts will notify your tablet.`,
        type: 'system',
        chimeType: 'success',
      });
    } else {
      showToast('Notification permission was blocked or dismissed.');
    }
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    addReminder({
      label: newTitle.trim(),
      time: newTime,
      shift: newShift,
      enabled: true,
    });

    setNewTitle('');
    showToast('Study reminder added!');
  };

  const modalContent = (
    <div
      style={{ zIndex: 99999 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto animate-overlay-fade"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <SwipeableModalCard
        onClose={onClose}
        isLight={isLight}
        className={`w-full max-w-xl md:max-w-2xl landscape:max-w-3xl border rounded-3xl p-5 sm:p-7 landscape:p-4 space-y-4 landscape:space-y-2.5 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[96vh] overflow-y-auto overflow-x-hidden ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : 'bg-zinc-950 border-zinc-800 text-white'
        }`}
      >
        <div className="flex items-center justify-between border-b pb-2.5 border-zinc-800/80">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shadow-sm">
              <BellRing className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`font-extrabold text-base ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                Study Reminders & Shift Alarms
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
              isLight ? 'text-zinc-500 hover:text-black hover:bg-zinc-200' : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
            }`}
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 landscape:grid-cols-2 gap-3.5 items-start">
          {/* Left Column: Permission Status & Reminders List */}
          <div className="space-y-3">
            {/* Permission Status Banner */}
            <div className={`p-3 rounded-2xl border flex items-center justify-between ${
              isLight ? 'bg-amber-50/50 border-amber-200/80' : 'bg-zinc-900 border-zinc-800'
            }`}>
              <div className="space-y-0.5">
                <span className={`text-[10px] font-mono ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  BROWSER PUSH STATUS
                </span>
                <div className="flex items-center space-x-2">
                  {permStatus === 'granted' ? (
                    <span className="text-xs font-bold font-mono text-emerald-500 dark:text-emerald-400 flex items-center">
                      <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Active & Enabled
                    </span>
                  ) : (
                    <span className="text-xs font-bold font-mono text-amber-600 dark:text-amber-400 flex items-center">
                      <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Permission Required
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {permStatus !== 'granted' ? (
                  <button
                    onClick={handleRequestPermission}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[11px] font-mono cursor-pointer shadow"
                  >
                    ENABLE PUSH
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      onClose();
                      setIsNotificationCenterOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 text-[11px] font-mono font-bold cursor-pointer flex items-center space-x-1"
                  >
                    <span>Inbox</span>
                    {unreadNotificationCount > 0 && (
                      <span className="w-3.5 h-3.5 rounded-full bg-amber-500 text-black text-[9px] flex items-center justify-center font-bold">
                        {unreadNotificationCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Reminders List */}
            <div className="space-y-2 max-h-48 landscape:max-h-40 overflow-y-auto overscroll-contain pr-1">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                    rem.enabled
                      ? isLight
                        ? 'bg-white border-zinc-200 shadow-sm'
                        : 'bg-zinc-900 border-zinc-700'
                      : isLight
                      ? 'bg-zinc-100 border-zinc-200 opacity-60'
                      : 'bg-zinc-950 border-zinc-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className={`font-mono font-bold text-xs ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                          {rem.time}
                        </span>
                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 font-mono">
                          {rem.label}
                        </span>
                      </div>
                      <span className={`text-[9px] font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                        {rem.shift} &bull; Daily
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => toggleReminder(rem.id)}
                      className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                        rem.enabled ? 'bg-amber-500' : isLight ? 'bg-zinc-300' : 'bg-zinc-800'
                      }`}
                      title={rem.enabled ? 'Disable reminder' : 'Enable reminder'}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded-full bg-black transition-transform absolute top-0.5 ${
                          rem.enabled ? 'right-0.5' : 'left-0.5'
                        }`}
                      />
                    </button>
                    <button
                      onClick={() => deleteReminder(rem.id)}
                      className="p-1 rounded-lg text-zinc-400 hover:text-rose-500 cursor-pointer transition-colors"
                      title="Delete reminder"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Add Custom Reminder Form */}
          <div className="space-y-3">
            <form onSubmit={handleAddReminder} className="p-3.5 rounded-2xl border border-zinc-800/60 bg-zinc-900/30 space-y-2.5">
              <span className={`text-[11px] font-mono font-bold block ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
                ADD CUSTOM STUDY REMINDER
              </span>
              <div>
                <label className="block text-[10px] font-mono text-zinc-400 mb-1">Reminder Label</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Afternoon Problem Drill"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-zinc-300 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-zinc-400 mb-1">Alarm Time</label>
                <input
                  type="time"
                  required
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-zinc-300 text-amber-700 font-bold' : 'bg-zinc-900 border-zinc-800 text-amber-400'
                  }`}
                />
              </div>

              <button
                type="submit"
                className={`w-full py-2.5 rounded-xl text-black font-extrabold text-xs font-mono flex items-center justify-center space-x-1 cursor-pointer transition-all shadow-md shadow-amber-500/20 active:scale-95 ${
                  isLight
                    ? 'bg-amber-500 hover:bg-amber-600'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>ADD REMINDER</span>
              </button>
            </form>
          </div>
        </div>
      </SwipeableModalCard>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
