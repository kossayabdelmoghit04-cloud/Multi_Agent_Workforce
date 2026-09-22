// ─────────────────────────────────────────────────────────────────
// AppSidebar — Fixed sidebar navigation
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import type { FC } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  DashboardIcon,
  RobotIcon,
  WorkflowIcon,
  TaskIcon,
  TeamIcon,
  SettingsIcon,
  InvitationIcon,
  OrgIcon,
  LogOutIcon,
  SparklesIcon,
} from '../common/Icons';

interface NavItem {
  key: string;
  labelKey: string;
  to: string;
  Icon: FC<{ className?: string; size?: number }>;
  disabled?: boolean;
}

const primaryNavItems: NavItem[] = [
  { key: 'dashboard', labelKey: 'nav.dashboard', to: '/dashboard', Icon: DashboardIcon },
  { key: 'agents', labelKey: 'nav.agents', to: '/agents', Icon: RobotIcon, disabled: true },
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
  onClose: () => void;
}

export function AppSidebar({ isOpen, onClose }: AppSidebarProps) {
  const { t } = useLanguage();
  const { user, logout } = useAuth();
  const { currentOrganization } = useOrganizations();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const initials = user
    ? `${user.name?.charAt(0) ?? ''}`.toUpperCase()
    : '?';

  return (
    <aside className={`app-sidebar ${isOpen ? 'sidebar-open' : ''}`} aria-label="Main navigation">
      {/* ── Logo ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/5">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex-shrink-0">
          <SparklesIcon size={16} className="text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white leading-tight truncate">Multi-Agent</p>
          <p className="text-xs text-slate-400 leading-tight">Workforce</p>
        </div>
      </div>

      {/* ── Organization badge ───────────────────────────────── */}
      {currentOrganization && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-white/5 border border-white/5">
          <p className="text-xs text-slate-400 leading-none mb-1">Organization</p>
          <p className="text-sm font-semibold text-white truncate">{currentOrganization.name}</p>
        </div>
      )}

      {/* ── Primary Nav ──────────────────────────────────────── */}
      <nav className="flex-1 px-3 pt-4 overflow-y-auto">
        <div className="mb-5">
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Overview
          </p>
          <ul className="flex flex-col gap-0.5 list-none m-0 p-0">
            {primaryNavItems.map((item) => (
              <li key={item.key}>
                {item.disabled ? (
                  <span
                    className="sidebar-nav-item opacity-40 cursor-not-allowed select-none"
                    aria-disabled="true"
                    title="Coming soon"
                  >
                    <item.Icon size={18} />
                    <span>{t(item.labelKey as Parameters<typeof t>[0])}</span>
                    <span className="ms-auto text-[9px] font-semibold tracking-wider text-slate-500 bg-white/5 px-1.5 py-0.5 rounded">
                      SOON
                    </span>
                  </span>
                ) : (
                  <NavLink
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <item.Icon size={18} />
                    <span>{t(item.labelKey as Parameters<typeof t>[0])}</span>
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Management
          </p>
          <ul className="flex flex-col gap-0.5 list-none m-0 p-0">
            {secondaryNavItems.map((item) => (
              <li key={item.key}>
                {item.disabled ? (
                  <span
                    className="sidebar-nav-item opacity-40 cursor-not-allowed select-none"
                    aria-disabled="true"
                    title="Coming soon"
                  >
                    <item.Icon size={18} />
                    <span>{t(item.labelKey as Parameters<typeof t>[0])}</span>
                    <span className="ms-auto text-[9px] font-semibold tracking-wider text-slate-500 bg-white/5 px-1.5 py-0.5 rounded">
                      SOON
                    </span>
                  </span>
                ) : (
                  <NavLink
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${isActive ? 'active' : ''}`
                    }
                  >
                    <item.Icon size={18} />
                    <span>{t(item.labelKey as Parameters<typeof t>[0])}</span>
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* ── User footer ──────────────────────────────────────── */}
      <div className="border-t border-white/5 p-3">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group">
          {/* Avatar */}
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-blue-500/40 to-violet-600/40 border border-white/10 flex-shrink-0 text-sm font-semibold text-white">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white leading-tight truncate">
              {user?.name ?? 'Unknown'}
            </p>
            <p className="text-xs text-slate-400 leading-tight truncate">{user?.email ?? ''}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="icon-btn opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOutIcon size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
