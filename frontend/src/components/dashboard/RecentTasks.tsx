import { useLanguage } from '../../i18n/LanguageContext';
import { formatDuration, formatNumber, formatRelativeMinutes } from '../../i18n/format';
import type { TranslationKey } from '../../i18n/translations';
import { mockRecentTasks } from '../../mocks/dashboard';
import type { RecentTask, TaskStatus } from '../../types/dashboard';
import { TaskIcon, ClockIcon } from '../common/Icons';
import { PreviewBadge } from './PreviewBadge';

export function RecentTasks() {
  const { t, language } = useLanguage();

  function getStatusBadge(status: TaskStatus) {
    const keys: Record<TaskStatus, TranslationKey> = {
      completed: 'tasks.status.completed', running: 'tasks.status.running',
      failed: 'tasks.status.failed', pending: 'tasks.status.pending', queued: 'tasks.status.queued',
    };
    return (
      <span className={`badge badge--${status}`}>
        {status === 'running' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping" aria-hidden="true" />}
        {t(keys[status])}
      </span>
    );
  }

  const taskText = (task: RecentTask) => ({
    name: t(task.nameKey as TranslationKey),
    agent: t(task.agentKey as TranslationKey),
    duration: task.durationSeconds === null ? '—' : formatDuration(task.durationSeconds, language),
    started: task.startedMinutesAgo === null
      ? t('tasks.status.queued')
      : formatRelativeMinutes(task.startedMinutesAgo, language),
  });

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b ui-border mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <TaskIcon size={18} className="ui-text-muted" />
          <h2 className="text-base font-bold ui-text-primary tracking-tight">{t('tasks.title')}</h2>
          <PreviewBadge />
          <span className="text-xs ui-text-muted font-medium">({formatNumber(mockRecentTasks.length, language)})</span>
        </div>
      </div>

      <div className="hidden sm:block overflow-x-auto -mx-5 px-5">
        <table className="w-full text-start text-xs border-collapse">
          <thead>
            <tr className="border-b ui-border ui-text-muted font-medium">
              <th className="pb-2.5 text-start font-semibold">{t('tasks.name')}</th>
              <th className="pb-2.5 text-start font-semibold">{t('tasks.agent')}</th>
              <th className="pb-2.5 text-start font-semibold">{t('tasks.status')}</th>
              <th className="pb-2.5 text-start font-semibold">{t('tasks.duration')}</th>
              <th className="pb-2.5 text-end font-semibold">{t('tasks.started')}</th>
            </tr>
          </thead>
          <tbody className="ui-divider divide-y">
            {mockRecentTasks.map((task) => {
              const text = taskText(task);
              return (
                <tr key={task.id} className="ui-hover transition-colors group">
                  <td className="py-3 ui-text-primary font-medium">{text.name}</td>
                  <td className="py-3 ui-text-secondary">{text.agent}</td>
                  <td className="py-3">{getStatusBadge(task.status)}</td>
                  <td className="py-3 ui-text-muted">
                    <span className="inline-flex items-center gap-1"><ClockIcon size={12} />{text.duration}</span>
                  </td>
                  <td className="py-3 ui-text-muted text-end">{text.started}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="sm:hidden flex flex-col ui-divider divide-y">
        {mockRecentTasks.map((task) => {
          const text = taskText(task);
          return (
            <article key={task.id} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold ui-text-primary truncate">{text.name}</h3>
                  <p className="text-xs ui-text-secondary mt-1 truncate">{text.agent}</p>
                </div>
                {getStatusBadge(task.status)}
              </div>
              <div className="flex items-center justify-between gap-3 mt-2 text-xs ui-text-muted">
                <span className="inline-flex items-center gap-1"><ClockIcon size={12} />{text.duration}</span>
                <span>{text.started}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
