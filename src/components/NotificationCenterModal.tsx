import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  Trash2,
  X,
  Clock,
  Flame,
  BookOpen,
  Sparkles,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Settings,
  RotateCw,
} from 'lucide-react';
import { useApp, AppView } from '../context/AppContext';
import { NotificationService } from '../services/notificationService';
import { SwipeableModalCard } from './SwipeableModalCard';
import { AppNotification } from '../types';

import { useModalDismiss } from '../hooks/useModalDismiss';

export const NotificationCenterModal: React.FC = () => {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    clearAllNotifications,
    sendNotification,
    isNotificationCenterOpen,
    setIsNotificationCenterOpen,
    setView,
    showToast,
  } = useApp();

  const [filter, setFilter] = useState<'all' | 'unread' | 'reminder' | 'timer'>('all');
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>(
    NotificationService.getPermissionStatus()
  );
  const [showTroubleshootHelp, setShowTroubleshootHelp] = useState(
    NotificationService.getPermissionStatus() === 'denied'
  );

  useModalDismiss(isNotificationCenterOpen, () => setIsNotificationCenterOpen(false));

  if (!isNotificationCenterOpen) return null;

  const handleRefreshPermission = () => {
    const current = NotificationService.getPermissionStatus();
    setPermissionStatus(current);
    if (current === 'granted') {
      showToast('🟢 Tablet notification permission detected as active!');
    } else if (current === 'denied') {
      showToast('Still blocked. Follow the WebIntoApp & Tablet setup steps below.');
    } else {
      showToast('Permission status: ' + current);
    }
  };

  const handleRequestPermission = async () => {
    const granted = await NotificationService.requestPermission();
    const status = NotificationService.getPermissionStatus();
    setPermissionStatus(status);
    if (granted) {
      showToast('🟢 Tablet Push Notifications enabled!');
      await sendNotification({
        title: '🎉 Tablet Push Notifications Enabled!',
        body: 'CELE study reminders will now alert your tablet lock screen and status bar.',
        type: 'system',
        chimeType: 'success',
      });
    } else {
      showToast('⚠️ Push notification permission was not granted.');
    }
  };

  const filteredNotifications = notifications.filter((notif) => {
    if (filter === 'unread') return !notif.read;
    if (filter === 'reminder') return notif.type === 'reminder';
    if (filter === 'timer') return notif.type === 'timer' || notif.type === 'streak';
    return true;
  });

  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const getNotifIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'reminder':
        return <Clock className="w-4 h-4 text-amber-500" />;
      case 'timer':
        return <BookOpen className="w-4 h-4 text-emerald-500" />;
      case 'streak':
        return <Flame className="w-4 h-4 text-orange-500" />;
      default:
        return <Sparkles className="w-4 h-4 text-sky-500" />;
    }
  };

  const modalContent = (
    <div
      id="notification-center-backdrop"
      style={{ zIndex: 99999 }}
      className="fixed inset-0 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={() => setIsNotificationCenterOpen(false)}
    >
      <SwipeableModalCard
        id="notification-center-modal"
        onClose={() => setIsNotificationCenterOpen(false)}
        className="bg-zinc-900 border border-zinc-800 text-zinc-100 w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scaleUp"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 bg-zinc-900/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  CELE Push Notifications
                </h2>
                {unreadNotificationCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-500 text-black">
                    {unreadNotificationCount} unread
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400">
                Study alerts & reminders
              </p>
            </div>
          </div>

          <button
            id="close-notif-center-btn"
            onClick={() => setIsNotificationCenterOpen(false)}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            title="Close notifications"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tablet System Permission Status Banner */}
        <div className="px-4 py-3 bg-zinc-950/70 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <Smartphone className="w-4 h-4 text-zinc-400" />
            <span className="text-zinc-400">Tablet OS Status:</span>
            {permissionStatus === 'granted' ? (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Active (Alerts Lock Screen & Status Bar)
              </span>
            ) : permissionStatus === 'denied' ? (
              <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                Blocked by browser/tablet settings
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                Permission required for tablet notifications
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefreshPermission}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              title="Re-check Tablet Permission Status"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setShowTroubleshootHelp(!showTroubleshootHelp)}
              className="px-2.5 py-1 rounded-lg text-xs font-mono font-medium border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-amber-500" />
              <span>WebIntoApp & Tablet Guide</span>
              {showTroubleshootHelp ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {permissionStatus !== 'granted' && (
              <button
                id="enable-tablet-push-btn"
                onClick={handleRequestPermission}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-black shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                Enable Tablet Push
              </button>
            )}
          </div>
        </div>

        {/* WebIntoApp & Tablet Settings Troubleshooting Accordion */}
        {showTroubleshootHelp && (
          <div className="p-4 bg-zinc-950 border-b border-zinc-800 text-xs text-zinc-300 space-y-3 animate-fadeIn">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-amber-400" /> Required Settings for WebIntoApp & Tablet
              </span>
              <button
                onClick={handleRefreshPermission}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-mono font-bold text-amber-400 flex items-center gap-1 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" /> Re-check Permission
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Step 1: WebIntoApp App Settings */}
              <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-mono text-[10px]">
                    1
                  </span>
                  <span>In WebIntoApp (App Settings):</span>
                </div>
                <ul className="space-y-1.5 pl-6 list-disc text-zinc-300 text-[11px]">
                  <li>
                    Click the <strong>Permissions</strong> tab (top right tab in your settings):
                    <span className="block text-amber-300 mt-0.5">
                      &bull; Turn ON <strong>Notifications / Push Notifications</strong> (POST_NOTIFICATIONS)
                    </span>
                    <span className="block text-zinc-400">
                      &bull; Turn ON <strong>Vibrate</strong> & <strong>Wake Lock</strong>
                    </span>
                  </li>
                  <li>
                    Click the <strong>Advanced</strong> tab:
                    <span className="block text-zinc-400">
                      &bull; Enable <strong>Service Workers</strong> & <strong>DOM Storage</strong>
                    </span>
                  </li>
                  <li>
                    Click <strong>OK</strong> and download the updated APK.
                  </li>
                </ul>
              </div>

              {/* Step 2: Tablet OS Settings */}
              <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-mono text-[10px]">
                    2
                  </span>
                  <span>On your Tablet (Android Settings):</span>
                </div>
                <ul className="space-y-1.5 pl-6 list-disc text-zinc-300 text-[11px]">
                  <li>
                    Go to <strong>Android Settings &gt; Apps</strong>.
                  </li>
                  <li>
                    Select your installed app (<strong>CELE Grind Tracker</strong>).
                  </li>
                  <li>
                    Tap <strong>Permissions &gt; Notifications</strong> and select <strong>&quot;Allow&quot;</strong>.
                  </li>
                  <li>
                    Under <strong>Battery</strong>, select <strong>&quot;Unrestricted&quot;</strong> so background review timers and alarm shifts fire when the tablet is locked.
                  </li>
                </ul>
              </div>
            </div>

            {/* Step 3: Best Practice Tip */}
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-[11px] text-amber-200">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Alternative (No WebIntoApp needed):</strong> You can also install this app directly as a native PWA on your tablet! Open the URL in <strong>Google Chrome</strong> on the tablet &rarr; tap the three dots (<strong>&vellip;</strong>) &rarr; tap <strong>&quot;Install app&quot;</strong> (or &quot;Add to Home screen&quot;). Chrome grants direct tablet OS push notification privileges automatically.
              </div>
            </div>
          </div>
        )}

        {/* Action Bar: Filters & Batch actions */}
        <div className="p-3 sm:px-5 border-b border-zinc-800 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-2">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              id="filter-all-btn"
              onClick={() => setFilter('all')}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-zinc-800 text-white border border-zinc-700'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              id="filter-unread-btn"
              onClick={() => setFilter('unread')}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                filter === 'unread'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              Unread ({unreadNotificationCount})
            </button>
            <button
              id="filter-reminder-btn"
              onClick={() => setFilter('reminder')}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                filter === 'reminder'
                  ? 'bg-zinc-800 text-white border border-zinc-700'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              Shifts
            </button>
            <button
              id="filter-timer-btn"
              onClick={() => setFilter('timer')}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                filter === 'timer'
                  ? 'bg-zinc-800 text-white border border-zinc-700'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
              }`}
            >
              Grind/Streaks
            </button>
          </div>

          {/* Quick Mark as Read & Clear */}
          <div className="flex items-center gap-2">
            {unreadNotificationCount > 0 && (
              <button
                id="mark-all-read-btn"
                onClick={markAllNotificationsAsRead}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors flex items-center gap-1.5"
                title="Mark all notifications as read"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mark All as Read</span>
              </button>
            )}

            {notifications.length > 0 && (
              <button
                id="clear-all-notifs-btn"
                onClick={clearAllNotifications}
                className="p-1.5 text-xs rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-800/60 transition-colors"
                title="Clear all notifications"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Notifications Scrollable List */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-2.5 min-h-[260px]">
          {filteredNotifications.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center py-12 text-center text-zinc-500">
              <div className="w-12 h-12 rounded-full bg-zinc-800/60 border border-zinc-700 flex items-center justify-center mb-3 text-zinc-400">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-zinc-300">
                {filter === 'unread' ? 'No unread notifications' : 'No notifications in this filter'}
              </p>
              <p className="text-xs text-zinc-500 max-w-xs mt-1">
                Scheduled study shifts and timer alerts will appear here and in your tablet's top notification bar.
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => (
              <div
                key={notif.id}
                id={`notification-item-${notif.id}`}
                className={`group relative p-3.5 sm:p-4 rounded-xl border transition-all ${
                  notif.read
                    ? 'bg-zinc-950/40 border-zinc-800/80 text-zinc-300 hover:border-zinc-700'
                    : 'bg-zinc-800/40 border-amber-500/40 text-zinc-100 shadow-sm shadow-amber-500/5'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Icon & Unread Dot */}
                  <div className="relative mt-0.5 flex-shrink-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        notif.read
                          ? 'bg-zinc-800 text-zinc-400'
                          : 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                      }`}
                    >
                      {getNotifIcon(notif.type)}
                    </div>
                    {!notif.read && (
                      <span
                        className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-zinc-900"
                        title="Unread notification"
                      />
                    )}
                  </div>

                  {/* Notification Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <h4
                        className={`text-sm font-semibold truncate ${
                          notif.read ? 'text-zinc-300' : 'text-amber-300'
                        }`}
                      >
                        {notif.title}
                      </h4>
                      <span className="text-[11px] text-zinc-500 whitespace-nowrap">
                        {formatTimeAgo(notif.timestamp)}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                      {notif.body}
                    </p>

                    {/* Actions on this notification */}
                    <div className="flex items-center gap-2 mt-2.5">
                      {/* Mark as Read Button */}
                      {!notif.read ? (
                        <button
                          id={`mark-read-${notif.id}`}
                          onClick={() => {
                            markNotificationAsRead(notif.id);
                            showToast('✓ Marked as read');
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 transition-colors"
                        >
                          <Check className="w-3 h-3" />
                          Mark as Read
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                          <CheckCheck className="w-3 h-3 text-emerald-500" />
                          Read
                        </span>
                      )}

                      {/* Optional Navigation Action */}
                      {notif.actionUrl && (
                        <button
                          id={`notif-nav-${notif.id}`}
                          onClick={() => {
                            markNotificationAsRead(notif.id);
                            setView(notif.actionUrl as AppView);
                            setIsNotificationCenterOpen(false);
                          }}
                          className="px-2 py-1 text-[11px] rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors flex items-center gap-1"
                        >
                          <span>Open View</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}

                      <button
                        id={`delete-notif-${notif.id}`}
                        onClick={() => deleteNotification(notif.id)}
                        className="ml-auto p-1 text-zinc-500 hover:text-rose-400 opacity-60 hover:opacity-100 transition-opacity"
                        title="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer: Automatic Push Status Bar & Quick Actions */}
        <div className="p-3 sm:p-4 bg-zinc-950 border-t border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="text-[11px] font-mono leading-tight">
              Push alerts automatically sent for study shifts, mockboards, streaks & milestones
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {unreadNotificationCount > 0 && (
              <button
                id="mark-all-read-btn"
                onClick={markAllNotificationsAsRead}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-medium transition-colors border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mark Read</span>
              </button>
            )}
            {notifications.length > 0 && (
              <button
                id="clear-all-notifs-btn"
                onClick={clearAllNotifications}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-rose-400 text-xs font-medium transition-colors border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}
          </div>
        </div>
      </SwipeableModalCard>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
