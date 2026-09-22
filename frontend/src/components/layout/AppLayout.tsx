// ─────────────────────────────────────────────────────────────────
// AppLayout — Main application shell
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { AppSidebar } from './AppSidebar';
import { AppTopbar } from './AppTopbar';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  // Close sidebar on resize to desktop
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    function handler(e: MediaQueryListEvent) {
      if (e.matches) setSidebarOpen(false);
    }
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sidebarOpen]);

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <AppSidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay lg:hidden"
          aria-hidden="true"
          onClick={closeSidebar}
        />
      )}

      {/* Main content area */}
      <main className="app-main" id="main-content">
        <AppTopbar onMenuClick={openSidebar} />
        <div className="app-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
