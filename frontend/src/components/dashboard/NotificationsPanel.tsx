// ─────────────────────────────────────────────────────────────────
// NotificationsPanel — Activity & System Alert Notifications
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { mockNotifications } from '../../mocks/dashboard';
import type { NotificationItem, NotificationType } from '../../types/dashboard';
import {
  CheckCircleIcon,
  AlertTriangleIcon,
  XCircleIcon,
  InfoIcon,
  BellIcon,
} from '../common/Icons';

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'success':
      return <CheckCircleIcon size={16} className="text-emerald-400" />;
    case 'warning':
      return <AlertTriangleIcon size={16} className="text-amber-400" />;
    case 'error':
      return <XCircleIcon size={16} className="text-rose-400" />;
    case 'info':
    default:
      return <InfoIcon size={16} className="text-blue-400" />;
  }
}

function getNotificationBg(type: NotificationType) {
  switch (type) {
    case 'success':
      return 'bg-emerald-500/10 border-emerald-500/20';
    case 'warning':
      return 'bg-amber-500/10 border-amber-500/20';
    case 'error':
      return 'bg-rose-500/10 border-rose-500/20';
    case 'info':
    default:
      return 'bg-blue-500/10 border-blue-500/20';
  }
}

export function NotificationsPanel() {
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState<NotificationItem[]>(mockNotifications);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleToggleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
        <div className="flex items-center gap-2">
          <BellIcon size={16} className="text-slate-400" />
          <h2 className="text-base font-bold text-white tracking-tight">
            {t('notifications.title')}
          </h2>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              {unreadCount}
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
          >
            {t('notifications.markAllRead')}
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="flex flex-col divide-y divide-slate-800/60 max-h-[380px] overflow-y-auto pr-1 -mr-1">
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            {t('notifications.empty')}
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => handleToggleRead(item.id)}
              className={`flex items-start gap-3 py-3 px-2 rounded-lg transition-colors cursor-pointer ${
                item.read ? 'opacity-70 hover:opacity-100' : 'bg-slate-800/25 hover:bg-slate-800/40'
              }`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleToggleRead(item.id);
                }
              }}
            >
              {/* Type Badge Icon */}
              <div
                className={`p-1.5 rounded-lg border flex-shrink-0 mt-0.5 ${getNotificationBg(
                  item.type
                )}`}
              >
                {getNotificationIcon(item.type)}
              </div>

              {/* Body */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-xs font-semibold text-slate-200 truncate">
                    {item.title}
                  </span>
                  <span className="text-[10px] text-slate-500 flex-shrink-0">
                    {item.time}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-snug line-clamp-2">
                  {item.body}
                </p>
              </div>

              {/* Unread indicator dot */}
              {!item.read && (
                <span
                  className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 self-center"
                  aria-label="Unread"
                />
              )}
            </div>
          ))
        )}
      </div>

      {/* Footer link */}
      <div className="pt-3 border-t border-slate-800/60 mt-3 text-center">
        <span className="text-xs font-medium text-slate-400 hover:text-slate-300 cursor-pointer">
          {t('notifications.viewAll')}
        </span>
      </div>
    </div>
  );
}
