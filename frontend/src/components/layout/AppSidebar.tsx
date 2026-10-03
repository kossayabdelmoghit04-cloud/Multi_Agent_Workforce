import { useEffect, useRef, type FC } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TranslationKey } from '../../i18n/translations';
import { hasOrganizationPermission, organizationPermissions } from '../../permissions/organizationPermissions';
import {
  DashboardIcon, RobotIcon, WorkflowIcon, TaskIcon, TeamIcon, SettingsIcon,
  InvitationIcon, OrgIcon, LogOutIcon, SparklesIcon, XIcon,
} from '../common/Icons';

interface NavItem {
  key: string;
  labelKey: TranslationKey;
  to: string;
  Icon: FC<{ className?: string; size?: number }>;
  disabled?: boolean;
}

const primaryNavItems: NavItem[] = [
  { key: 'dashboard', labelKey: 'nav.dashboard', to: '/dashboard', Icon: DashboardIcon },
  { key: 'agents', labelKey: 'nav.agents', to: '/agents', Icon: RobotIcon },
  { key: 'workflows', labelKey: 'nav.workflows', to: '/workflows', Icon: WorkflowIcon, disabled: true },
  { key: 'tasks', labelKey: 'nav.tasks', to: '/tasks', Icon: TaskIcon, disabled: true },
];

const secondaryNavItems: NavItem[] = [
  { key: 'organizations', labelKey: 'nav.organizations', to: '/organizations', Icon: OrgIcon },
  { key: 'team', labelKey: 'nav.team', to: '/organizations', Icon: TeamIcon },
  { key: 'invitations', labelKey: 'nav.invitations', to: '/invitations', Icon: InvitationIcon },
  { key: 'settings', labelKey: 'nav.settings', to: '/settings', Icon: SettingsIcon, disabled: true },
];

interface AppSidebarProps {
  isOpen: boolean;
  isMobile: boolean;
  onClose: () => void;
}

export function AppSidebar({ isOpen, isMobile, onClose }: AppSidebarProps) {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const { currentOrganization } = useOrganizations();
  const navigate = useNavigate();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isHidden = isMobile && !isOpen;

  useEffect(() => {
    if (isMobile && isOpen) requestAnimationFrame(() => closeButtonRef.current?.focus());
  }, [isMobile, isOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const renderItems = (items: NavItem[]) => items.map((item) => {
    const isAgentsItem = item.key === 'agents';
    const agentsAvailable = currentOrganization !== null
      && hasOrganizationPermission(currentOrganization, organizationPermissions.viewAgents);
    const disabled = item.disabled || (isAgentsItem && !agentsAvailable);
    const to = isAgentsItem && currentOrganization
      ? `/organizations/${currentOrganization.id}/agents`
      : item.to;

    return (
    <li key={item.key}>
      {disabled ? (
        <span className="sidebar-nav-item opacity-60 cursor-not-allowed select-none" aria-disabled="true" title={t(isAgentsItem ? 'agents.navigationUnavailable' : 'sidebar.comingSoonTitle')}>
          <item.Icon size={18} />
          <span>{t(item.labelKey)}</span>
          {!isAgentsItem && <span className="ms-auto text-xs font-semibold tracking-wide ui-text-muted ui-surface-soft px-1.5 py-0.5 rounded">
            {t('sidebar.comingSoon')}
          </span>}
        </span>
      ) : (
        <NavLink to={to} onClick={onClose} className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
          <item.Icon size={18} />
          <span>{t(item.labelKey)}</span>
        </NavLink>
      )}
    </li>
    );
  });

  return (
    <aside
      id="app-sidebar"
      className={`app-sidebar ${isOpen ? 'sidebar-open' : ''}`}
      aria-label={t('sidebar.mainNavigation')}
      aria-hidden={isHidden || undefined}
      inert={isHidden || undefined}
    >
      <div className="flex items-center gap-3 px-4 py-3 border-b ui-border">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex-shrink-0">
          <SparklesIcon size={16} className="text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold ui-text-primary leading-tight truncate">Multi-Agent</p>
          <p className="text-xs ui-text-muted leading-tight">Workforce</p>
        </div>
        <button ref={closeButtonRef} type="button" onClick={onClose} className="icon-btn lg:hidden" aria-label={t('sidebar.close')}>
          <XIcon size={18} />
        </button>
      </div>

      {currentOrganization && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg ui-surface-soft border ui-border">
          <p className="text-xs ui-text-muted leading-none mb-1">{t('sidebar.organization')}</p>
          <p className="text-sm font-semibold ui-text-primary truncate">{currentOrganization.name}</p>
        </div>
      )}

      <nav className="flex-1 px-3 pt-4 overflow-y-auto">
        <div className="mb-5">
          <p className="px-3 mb-1.5 text-xs font-semibold uppercase tracking-widest ui-text-muted">{t('sidebar.overview')}</p>
          <ul className="flex flex-col gap-0.5 list-none m-0 p-0">{renderItems(primaryNavItems)}</ul>
        </div>
        <div>
          <p className="px-3 mb-1.5 text-xs font-semibold uppercase tracking-widest ui-text-muted">{t('sidebar.management')}</p>
          <ul className="flex flex-col gap-0.5 list-none m-0 p-0">{renderItems(secondaryNavItems)}</ul>
        </div>
      </nav>

      <div className="border-t ui-border p-3">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg ui-hover transition-colors group">
          <div className="flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-blue-500/40 to-violet-600/40 border ui-border-strong flex-shrink-0 text-sm font-semibold ui-text-primary">
            {user ? user.name?.charAt(0).toUpperCase() : '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium ui-text-primary leading-tight truncate">{user?.name ?? t('sidebar.unknownUser')}</p>
            <p className="text-xs ui-text-muted leading-tight truncate">{user?.email ?? ''}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="icon-btn opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity"
            aria-label={t('sidebar.signOut')}
            title={t('sidebar.signOut')}
          >
            <LogOutIcon size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
