// ─────────────────────────────────────────────────────────────────
// AppLayout — Main application shell
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback, useRef } from 'react';
import { Outlet } from 'react-router-dom';
import { AppSidebar } from './AppSidebar';
import { AppTopbar } from './AppTopbar';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 1023px)').matches
      : true,
  );
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback((restoreFocus = true) => {
    setSidebarOpen(false);
    if (restoreFocus) requestAnimationFrame(() => menuButtonRef.current?.focus());
  }, []);

  // Close sidebar on resize to desktop
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    function handler(e: MediaQueryListEvent) {
      setIsMobile(!e.matches);
      if (e.matches) setSidebarOpen(false);
    }
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') closeSidebar(true);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [closeSidebar, sidebarOpen]);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <AppSidebar isOpen={sidebarOpen} isMobile={isMobile} onClose={() => closeSidebar(true)} />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay lg:hidden"
          aria-hidden="true"
          onClick={() => closeSidebar(true)}
        />
      )}

      {/* Main content area */}
      <main className="app-main" id="main-content">
        <AppTopbar onMenuClick={openSidebar} menuButtonRef={menuButtonRef} menuExpanded={sidebarOpen} />
        <div className="app-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
