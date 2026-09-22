// ─────────────────────────────────────────────────────────────────
// QuickActions — Fast Shortcuts with Strict RBAC & Disabled States
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { hasOrganizationPermission } from '../../permissions/organizationPermissions';
import {
  RobotIcon,
  WorkflowIcon,
  TaskIcon,
  InvitationIcon,
} from '../common/Icons';

export function QuickActions() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { currentOrganization } = useOrganizations();

  const canInvite = currentOrganization
    ? hasOrganizationPermission(currentOrganization, 'organization.invitations.create')
    : false;

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <h2 className="text-base font-bold text-white tracking-tight">
          {t('quickActions.title')}
        </h2>
      </div>

      {/* 2x2 Grid of Actions */}
      <div className="grid grid-cols-2 gap-3">
        {/* Action 1: Invite Member (RBAC Driven) */}
        <button
          type="button"
          disabled={!canInvite}
          aria-disabled={!canInvite}
          onClick={() => {
            if (canInvite) navigate('/invitations');
          }}
          title={
            canInvite
              ? t('quickActions.inviteMember')
              : 'You do not have permission to invite members'
          }
          className={`group flex flex-col items-start justify-between p-3.5 rounded-xl border text-start transition-all duration-200 ${
            canInvite
              ? 'bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20 hover:border-blue-500/50 cursor-pointer shadow-sm hover:shadow-blue-500/10'
              : 'bg-slate-900/40 border-slate-800/60 opacity-50 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div
              className={`p-2 rounded-lg ${
                canInvite ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-800 text-slate-500'
              }`}
            >
              <InvitationIcon size={18} />
            </div>
            {canInvite && (
              <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">
                Active
              </span>
            )}
          </div>
          <span className="text-xs font-semibold text-white group-hover:text-blue-200 transition-colors">
            {t('quickActions.inviteMember')}
          </span>
        </button>

        {/* Action 2: Create Agent (Disabled / Coming Soon) */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          title={t('quickActions.notAvailable')}
          className="flex flex-col items-start justify-between p-3.5 rounded-xl border border-slate-800/60 bg-slate-900/30 opacity-60 cursor-not-allowed text-start"
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div className="p-2 rounded-lg bg-slate-800 text-violet-400/60">
              <RobotIcon size={18} />
            </div>
            <span className="text-[10px] font-medium text-slate-400 px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700/50">
              {t('quickActions.comingSoon')}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-300">
            {t('quickActions.createAgent')}
          </span>
        </button>

        {/* Action 3: New Workflow (Disabled / Coming Soon) */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          title={t('quickActions.notAvailable')}
          className="flex flex-col items-start justify-between p-3.5 rounded-xl border border-slate-800/60 bg-slate-900/30 opacity-60 cursor-not-allowed text-start"
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div className="p-2 rounded-lg bg-slate-800 text-cyan-400/60">
              <WorkflowIcon size={18} />
            </div>
            <span className="text-[10px] font-medium text-slate-400 px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700/50">
              {t('quickActions.comingSoon')}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-300">
            {t('quickActions.newWorkflow')}
          </span>
        </button>

        {/* Action 4: Create Task (Disabled / Coming Soon) */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          title={t('quickActions.notAvailable')}
          className="flex flex-col items-start justify-between p-3.5 rounded-xl border border-slate-800/60 bg-slate-900/30 opacity-60 cursor-not-allowed text-start"
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div className="p-2 rounded-lg bg-slate-800 text-amber-400/60">
              <TaskIcon size={18} />
            </div>
            <span className="text-[10px] font-medium text-slate-400 px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-700/50">
              {t('quickActions.comingSoon')}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-300">
            {t('quickActions.createTask')}
          </span>
        </button>
      </div>
    </div>
  );
}
