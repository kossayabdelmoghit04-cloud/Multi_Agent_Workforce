// ─────────────────────────────────────────────────────────────────
// TopbarOrganizationSwitcher — Connected to OrganizationContext
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useRef, useState, useEffect } from 'react';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { ChevronDownIcon, OrgIcon } from '../common/Icons';

export function TopbarOrganizationSwitcher() {
  const { organizations, currentOrganization, selectOrganization } = useOrganizations();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/8 hover:border-white/20 transition-all text-sm font-medium text-white max-w-[180px] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
      >
        <OrgIcon size={14} className="text-blue-400 flex-shrink-0" />
        <span className="truncate">{currentOrganization.name}</span>
        <ChevronDownIcon
          size={14}
          className={`text-slate-400 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select organization"
          className="absolute start-0 top-full mt-2 w-56 z-50 rounded-xl border border-white/10 bg-[#0f1829] shadow-2xl overflow-hidden animate-fade-in"
        >
          <div className="px-3 py-2 border-b border-white/5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Switch Organization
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
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm text-start transition-colors
                      ${isSelected
                        ? 'bg-blue-500/15 text-blue-300'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                  >
                    <div className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0
                      ${isSelected ? 'bg-blue-500/30 text-blue-300' : 'bg-white/10 text-slate-300'}`}>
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
