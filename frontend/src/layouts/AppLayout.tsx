import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { fetchApiHealth } from '../services/api';

const routeMeta: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Engineering Dashboard',
    subtitle: 'System overview, container metrics, and optimization telemetry',
  },
  '/projects': {
    title: 'My Projects',
    subtitle: 'Create, organize, and manage 3D storage optimization workspaces',
  },
  '/containers': {
    title: 'Container Setup',
    subtitle: 'Configure 3D container dimensions, weight limits, and unit standards',
  },
  '/objects': {
    title: 'Object Manager',
    subtitle: 'Define packable SKUs, dimensions, weights, and rotation constraints',
  },
  '/workspace': {
    title: '3D Storage Workspace',
    subtitle: 'Interactive Three.js spatial inspection and placement verification',
  },
  '/algorithms': {
    title: 'Algorithm Comparison',
    subtitle: 'Benchmark FFD, BFD, Greedy, and Backtracking solvers',
  },
  '/analytics': {
    title: 'Analytics',
    subtitle: 'Historical space utilization, runtime, and packing efficiency',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Account, Supabase integration, and engineering unit preferences',
  },
};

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

  const meta = routeMeta[location.pathname] ?? {
    title: 'Cubix',
    subtitle: 'Intelligent 3D Storage Optimization System',
  };

  return (
    <div className="flex h-screen overflow-hidden bg-charcoal-950 text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar
          title={meta.title}
          subtitle={meta.subtitle}
          apiConnected={apiConnected}
          onOpenMobileNav={() => setMobileOpen(true)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-7xl space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
