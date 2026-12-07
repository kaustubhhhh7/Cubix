import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { fetchApiHealth } from '../services/api';

function getRouteMeta(pathname: string): { title: string; breadcrumb: string } {
  if (pathname === '/') {
    return { title: 'Logistics Operations Dashboard', breadcrumb: 'Dashboard' };
  }
  if (pathname.startsWith('/projects')) {
    return { title: 'Project Registry', breadcrumb: 'Projects' };
  }
  if (pathname.startsWith('/workspace')) {
    return { title: '3D Packing Workspace', breadcrumb: 'Packing Workspace' };
  }
  if (pathname.startsWith('/results')) {
    return { title: 'Results & Statistical Comparison', breadcrumb: 'Results & Comparison' };
  }
  return { title: 'Cubix', breadcrumb: 'Portal' };
}

export function AppLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [apiConnected, setApiConnected] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetchApiHealth()
      .then(() => {
        if (active) setApiConnected(true);
      })
      .catch(() => {
        if (active) setApiConnected(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const meta = getRouteMeta(location.pathname);

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F7F2] text-[#263640]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar
          title={meta.title}
          breadcrumb={meta.breadcrumb}
          apiConnected={apiConnected}
          onOpenMobileNav={() => setMobileOpen(true)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1440px] space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
