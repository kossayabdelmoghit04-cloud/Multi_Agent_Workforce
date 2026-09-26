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
import type { TranslationKey } from '../../i18n/translations';
import { formatNumber, formatRelativeMinutes } from '../../i18n/format';
import { PreviewBadge } from './PreviewBadge';

function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'success':
      return <CheckCircleIcon size={16} className="text-status-success" />;
    case 'warning':
      return <AlertTriangleIcon size={16} className="text-status-warning" />;
    case 'error':
      return <XCircleIcon size={16} className="text-status-error" />;
    case 'info':
    default:
      return <InfoIcon size={16} className="text-status-info" />;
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
  const { t, language } = useLanguage();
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
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b ui-border mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <BellIcon size={16} className="ui-text-muted" />
          <h2 className="text-base font-bold ui-text-primary tracking-tight">
            {t('notifications.title')}
          </h2>
          <PreviewBadge />
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
              {formatNumber(unreadCount, language)}
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="min-h-11 text-xs font-medium text-blue-600 hover:text-blue-500 transition-colors rounded px-2"
          >
            {t('notifications.markAllRead')}
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="flex flex-col ui-divider divide-y max-h-[380px] overflow-y-auto pe-1 -me-1">
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-xs ui-text-muted">
            {t('notifications.empty')}
          </div>
        ) : (
          notifications.map((item) => {
            const title = t(item.titleKey as TranslationKey);
            return (
            <button
              type="button"
              key={item.id}
              onClick={() => handleToggleRead(item.id)}
              aria-label={t('notifications.toggleRead', { title })}
              className={`w-full flex items-start gap-3 py-3 px-2 rounded-lg text-start transition-colors ${
                item.read ? 'opacity-75 hover:opacity-100' : 'ui-surface-soft ui-hover'
              }`}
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
                  <span className="text-xs font-semibold ui-text-primary truncate">
                    {title}
                  </span>
                  <span className="text-xs ui-text-muted flex-shrink-0">
                    {formatRelativeMinutes(item.minutesAgo, language)}
                  </span>
                </div>
                <span className="block text-xs ui-text-secondary leading-snug line-clamp-2">
                  {t(item.bodyKey as TranslationKey)}
                </span>
              </div>

              {/* Unread indicator dot */}
              {!item.read && (
                <span
                  className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0 self-center"
                  aria-label={t('notifications.unread')}
                />
              )}
            </button>
          )})
        )}
      </div>

    </div>
  );
}
