import type { RefObject } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { MenuIcon, SearchIcon, BellIcon } from '../common/Icons';
import { TopbarOrganizationSwitcher } from './TopbarOrganizationSwitcher';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';
import { useOptionalOrganizations } from '../../organizations/OrganizationContext';

interface AppTopbarProps {
  onMenuClick: () => void;
  menuButtonRef: RefObject<HTMLButtonElement | null>;
  menuExpanded: boolean;
}

export function AppTopbar({ onMenuClick, menuButtonRef, menuExpanded }: AppTopbarProps) {
  const { t } = useLanguage();
  const orgCtx = useOptionalOrganizations();

  return (
    <header className="app-topbar" role="banner">
      <button
        ref={menuButtonRef}
        type="button"
        id="sidebar-toggle-btn"
        className="icon-btn lg:hidden flex-shrink-0"
        aria-label={t('topbar.toggleSidebar')}
        aria-controls="app-sidebar"
        aria-expanded={menuExpanded}
        onClick={onMenuClick}
      >
        <MenuIcon size={20} />
      </button>

      {orgCtx && (
        <div className="topbar-organization flex-shrink-0 min-w-0">
          <TopbarOrganizationSwitcher />
        </div>
      )}

      <button
        type="button"
        disabled
        aria-disabled="true"
        title={t('topbar.searchUnavailable')}
        className="topbar-control flex-1 max-w-sm hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border ui-border ui-surface-disabled text-sm"
      >
        <SearchIcon size={14} className="flex-shrink-0" />
        <span>{t('topbar.search')}</span>
        <span className="ms-auto text-xs">{t('common.unavailable')}</span>
      </button>

      <div className="flex items-center gap-0.5 sm:gap-1 ms-auto flex-shrink-0">
        <LanguageSwitcher />
        <ThemeSwitcher />
        <button
          type="button"
          id="notifications-btn"
          className="icon-btn relative"
          disabled
          aria-disabled="true"
          aria-label={t('topbar.notificationsUnavailable')}
          title={t('topbar.notificationsUnavailable')}
        >
          <BellIcon size={18} />
        </button>
        <button
          type="button"
          disabled
          aria-disabled="true"
          aria-label={t('topbar.searchUnavailable')}
          title={t('topbar.searchUnavailable')}
          className="icon-btn md:hidden"
        >
          <SearchIcon size={18} />
        </button>
      </div>
    </header>
  );
}
