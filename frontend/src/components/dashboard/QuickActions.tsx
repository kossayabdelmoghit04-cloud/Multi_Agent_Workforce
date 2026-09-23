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
      <div className="flex items-center justify-between pb-3 border-b ui-border mb-4">
        <h2 className="text-base font-bold ui-text-primary tracking-tight">
          {t('quickActions.title')}
        </h2>
      </div>

      {/* 2x2 Grid of Actions */}
      <div className="quick-actions-grid grid gap-3">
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
              : t('quickActions.noInvitePermission')
          }
          className={`group flex flex-col items-start justify-between p-3.5 rounded-xl border text-start transition-all duration-200 ${
            canInvite
              ? 'bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20 hover:border-blue-500/50 cursor-pointer shadow-sm hover:shadow-blue-500/10'
              : 'ui-surface-disabled ui-border opacity-70 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div
              className={`p-2 rounded-lg ${
                canInvite ? 'bg-blue-500/20 text-blue-500' : 'ui-surface-soft ui-text-muted'
              }`}
            >
              <InvitationIcon size={18} />
            </div>
            {canInvite && (
              <span className="text-xs font-semibold text-blue-500 uppercase tracking-wider">
                {t('quickActions.active')}
              </span>
            )}
          </div>
          <span className="text-xs font-semibold ui-text-primary transition-colors">
            {t('quickActions.inviteMember')}
          </span>
        </button>

        {/* Action 2: Create Agent (Disabled / Coming Soon) */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          title={t('quickActions.notAvailable')}
          className="flex flex-col items-start justify-between p-3.5 rounded-xl border ui-border ui-surface-disabled opacity-70 cursor-not-allowed text-start"
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div className="p-2 rounded-lg ui-surface-soft text-violet-500">
              <RobotIcon size={18} />
            </div>
            <span className="text-xs font-medium ui-text-muted px-1.5 py-0.5 rounded ui-surface-soft border ui-border">
              {t('quickActions.comingSoon')}
            </span>
          </div>
          <span className="text-xs font-semibold ui-text-secondary">
            {t('quickActions.createAgent')}
          </span>
        </button>

        {/* Action 3: New Workflow (Disabled / Coming Soon) */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          title={t('quickActions.notAvailable')}
          className="flex flex-col items-start justify-between p-3.5 rounded-xl border ui-border ui-surface-disabled opacity-70 cursor-not-allowed text-start"
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div className="p-2 rounded-lg ui-surface-soft text-cyan-600">
              <WorkflowIcon size={18} />
            </div>
            <span className="text-xs font-medium ui-text-muted px-1.5 py-0.5 rounded ui-surface-soft border ui-border">
              {t('quickActions.comingSoon')}
            </span>
          </div>
          <span className="text-xs font-semibold ui-text-secondary">
            {t('quickActions.newWorkflow')}
          </span>
        </button>

        {/* Action 4: Create Task (Disabled / Coming Soon) */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          title={t('quickActions.notAvailable')}
          className="flex flex-col items-start justify-between p-3.5 rounded-xl border ui-border ui-surface-disabled opacity-70 cursor-not-allowed text-start"
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div className="p-2 rounded-lg ui-surface-soft text-amber-600">
              <TaskIcon size={18} />
            </div>
            <span className="text-xs font-medium ui-text-muted px-1.5 py-0.5 rounded ui-surface-soft border ui-border">
              {t('quickActions.comingSoon')}
            </span>
          </div>
          <span className="text-xs font-semibold ui-text-secondary">
            {t('quickActions.createTask')}
          </span>
        </button>
      </div>
    </div>
  );
}
