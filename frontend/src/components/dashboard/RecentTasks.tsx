// ─────────────────────────────────────────────────────────────────
// RecentTasks — Tasks Execution Table
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useLanguage } from '../../i18n/LanguageContext';
import { mockRecentTasks } from '../../mocks/dashboard';
import type { TaskStatus } from '../../types/dashboard';
import { TaskIcon, ClockIcon } from '../common/Icons';

export function RecentTasks() {
  const { t } = useLanguage();

  function getStatusBadge(status: TaskStatus) {
    let label = status as string;
    let badgeClass = 'badge--pending';

    switch (status) {
      case 'completed':
        label = t('tasks.status.completed');
        badgeClass = 'badge--completed';
        break;
      case 'running':
        label = t('tasks.status.running');
        badgeClass = 'badge--running';
        break;
      case 'failed':
        label = t('tasks.status.failed');
        badgeClass = 'badge--failed';
        break;
      case 'pending':
        label = t('tasks.status.pending');
        badgeClass = 'badge--pending';
        break;
      case 'queued':
        label = t('tasks.status.queued');
        badgeClass = 'badge--queued';
        break;
    }

    return (
      <span className={`badge ${badgeClass}`}>
        {status === 'running' && (
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
        )}
        {label}
      </span>
    );
  }

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <TaskIcon size={18} className="text-slate-400" />
          <h2 className="text-base font-bold text-white tracking-tight">
            {t('tasks.title')}
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            ({mockRecentTasks.length})
          </span>
        </div>
        <span className="text-xs font-medium text-slate-400 hover:text-slate-300 cursor-pointer">
          {t('tasks.viewAll')}
        </span>
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-start text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-medium">
              <th className="pb-2.5 text-start font-semibold">{t('tasks.name')}</th>
              <th className="pb-2.5 text-start font-semibold">{t('tasks.agent')}</th>
              <th className="pb-2.5 text-start font-semibold">{t('tasks.status')}</th>
              <th className="pb-2.5 text-start font-semibold hidden sm:table-cell">
                {t('tasks.duration')}
              </th>
              <th className="pb-2.5 text-end font-semibold">{t('tasks.started')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {mockRecentTasks.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  {t('tasks.empty')}
                </td>
              </tr>
            ) : (
              mockRecentTasks.map((task) => (
                <tr
                  key={task.id}
                  className="hover:bg-slate-800/30 transition-colors group"
                >
                  <td className="py-3 text-white font-medium group-hover:text-blue-400 transition-colors">
                    {task.name}
                  </td>
                  <td className="py-3 text-slate-300">{task.agent}</td>
                  <td className="py-3">{getStatusBadge(task.status)}</td>
                  <td className="py-3 text-slate-400 hidden sm:table-cell">
                    <span className="inline-flex items-center gap-1">
                      <ClockIcon size={12} className="text-slate-500" />
                      {task.duration}
                    </span>
                  </td>
                  <td className="py-3 text-slate-400 text-end">{task.startedAt}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
