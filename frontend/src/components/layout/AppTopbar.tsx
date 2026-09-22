// ─────────────────────────────────────────────────────────────────
// AppTopbar — Sticky top navigation bar
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useLanguage } from '../../i18n/LanguageContext';
import { MenuIcon, SearchIcon, BellIcon } from '../common/Icons';
import { TopbarOrganizationSwitcher } from './TopbarOrganizationSwitcher';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useOptionalOrganizations } from '../../organizations/OrganizationContext';

interface AppTopbarProps {
  onMenuClick: () => void;
}

export function AppTopbar({ onMenuClick }: AppTopbarProps) {
  const { t } = useLanguage();
  const orgCtx = useOptionalOrganizations();

  return (
    <header className="app-topbar" role="banner">
      {/* ── Hamburger (mobile) ─────────────────────────────── */}
      <button
        type="button"
        id="sidebar-toggle-btn"
        className="icon-btn lg:hidden flex-shrink-0"
        aria-label={t('topbar.toggleSidebar')}
        onClick={onMenuClick}
      >
        <MenuIcon size={20} />
      </button>

      {/* ── Organization Switcher ───────────────────────────── */}
      {orgCtx && (
        <div className="flex-shrink-0">
          <TopbarOrganizationSwitcher />
        </div>
      )}

      {/* ── Search ──────────────────────────────────────────── */}
      <div className="flex-1 max-w-sm hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/8 bg-white/4 text-sm text-slate-400 cursor-text hover:border-white/15 transition-colors">
        <SearchIcon size={14} className="flex-shrink-0" />
        <span>{t('topbar.search')}</span>
      </div>

      {/* ── Right controls ──────────────────────────────────── */}
      <div className="flex items-center gap-1 ms-auto">
        <LanguageSwitcher />
        <ThemeSwitcher />
        <button
          type="button"
          id="notifications-btn"
          className="icon-btn relative"
          aria-label="Notifications"
        >
          <BellIcon size={18} />
          {/* Unread indicator */}
          <span
            className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-blue-400 border-2 border-[#0f1829]"
            aria-hidden="true"
          />
        </button>
      </div>
    </header>
  );
}
