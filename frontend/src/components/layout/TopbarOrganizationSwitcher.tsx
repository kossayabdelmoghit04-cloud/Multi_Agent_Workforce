// ─────────────────────────────────────────────────────────────────
// TopbarOrganizationSwitcher — Connected to OrganizationContext
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useRef, useState, useEffect } from 'react';
import { matchPath, useLocation, useNavigate } from 'react-router-dom';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { ChevronDownIcon, OrgIcon } from '../common/Icons';

export function TopbarOrganizationSwitcher() {
  const { organizations, currentOrganization, selectOrganization } = useOrganizations();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  if (!currentOrganization) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        id="org-switcher-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('organization.switch')}
        onClick={() => setOpen((v) => !v)}
        className="topbar-control flex items-center gap-2 px-3 py-1.5 rounded-lg border ui-border ui-surface-soft ui-hover transition-all text-sm font-medium ui-text-primary max-w-[180px]"
      >
        <OrgIcon size={14} className="text-blue-400 flex-shrink-0" />
        <span className="topbar-organization-label truncate">{currentOrganization.name}</span>
        <ChevronDownIcon
          size={14}
          className={`ui-text-muted flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('organization.select')}
          className="absolute start-0 top-full mt-2 w-56 max-w-[calc(100vw-1rem)] z-50 rounded-xl border ui-dropdown shadow-2xl overflow-hidden animate-fade-in"
        >
          <div className="px-3 py-2 border-b ui-border">
            <p className="text-xs font-semibold uppercase tracking-widest ui-text-muted">
              {t('organization.switch')}
            </p>
          </div>
          <ul className="py-1 max-h-60 overflow-y-auto">
            {organizations.map((org) => {
              const isSelected = org.id === currentOrganization.id;
              return (
                <li key={org.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      selectOrganization(org.id);
                      setOpen(false);
                      if (matchPath('/organizations/:organizationId/agents/new', location.pathname)) {
                        navigate(`/organizations/${org.id}/agents/new`);
                      } else if (matchPath('/organizations/:organizationId/agents', location.pathname)) {
                        navigate(`/organizations/${org.id}/agents`);
                      }
                    }}
                    className={`w-full min-h-11 flex items-center gap-3 px-3 py-2.5 text-sm text-start transition-colors
                      ${isSelected
                        ? 'bg-blue-500/15 text-blue-300'
                        : 'ui-text-secondary ui-hover'
                      }`}
                  >
                    <div className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0
                      ${isSelected ? 'bg-blue-500/30 text-blue-300' : 'ui-surface-soft ui-text-secondary'}`}>
                      {org.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="truncate flex-1">{org.name}</span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
