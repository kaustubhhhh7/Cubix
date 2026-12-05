import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  FolderKanban,
  Gauge,
  PackageCheck,
  Plus,
} from 'lucide-react';
import { AlgorithmChart, type AlgorithmMetricPoint } from '../components/AlgorithmChart';
import { PlaceholderBanner } from '../components/PlaceholderBanner';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';

const recentProjects: Array<{
  id: string;
  name: string;
  container: string;
  status: string;
  updatedAt: string;
}> = [];

const algorithmMetrics: AlgorithmMetricPoint[] = [];

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <PlaceholderBanner
        title="Phase 1 Foundation Active"
        phase="Phase 2"
        description="Core UI shell, routing, database schema, and FastAPI architecture are ready. Live project persistence and 3D packing solvers (FFD, BFD, Greedy, Backtracking) will be connected in Phase 2—no mock optimization results are displayed."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Projects"
          value={0}
          hint="Saved optimization workspaces"
          icon={FolderKanban}
          accent="blue"
        />
        <StatCard
          label="Total Containers"
          value={0}
          hint="Configured 3D storage specs"
          icon={Box}
          accent="cyan"
        />
        <StatCard
          label="Objects Packed"
          value={0}
          hint="Verified placements across runs"
          icon={PackageCheck}
          accent="blue"
        />
        <StatCard
          label="Avg Space Utilization"
          value="—"
          hint="Populated after first solver run"
          icon={Gauge}
          accent="cyan"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          title="Algorithm Performance"
          description="Space utilization (%) across packing algorithms"
          className="lg:col-span-2"
          action={
            <Link
              to="/algorithms"
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              <span>Compare solvers</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          <AlgorithmChart data={algorithmMetrics} />
        </SectionCard>

        <SectionCard
          title="Quick Actions"
          description="Initialize a new 3D packing workflow"
        >
          <div className="space-y-3">
            <Link
              to="/projects"
              className="flex items-center justify-between rounded-lg border border-electric-500/30 bg-electric-600/15 px-4 py-3 text-sm font-medium text-slate-100 transition-colors hover:bg-electric-600/25"
            >
              <span className="flex items-center gap-2.5">
                <Plus className="h-4 w-4 text-cyan-400" />
                Create Optimization Project
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              to="/containers"
              className="flex items-center justify-between rounded-lg border border-charcoal-700 bg-charcoal-950/60 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-charcoal-700 hover:bg-charcoal-850"
            >
              <span>Configure Container</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </Link>

            <Link
              to="/workspace"
              className="flex items-center justify-between rounded-lg border border-charcoal-700 bg-charcoal-950/60 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:border-charcoal-700 hover:bg-charcoal-850"
            >
              <span>Open 3D Workspace</span>
              <ArrowRight className="h-4 w-4 text-slate-500" />
            </Link>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Recent Projects"
        description="Latest optimization projects stored in Supabase"
        action={
          <Link
            to="/projects"
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            View all
          </Link>
        }
      >
        {recentProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-charcoal-700 bg-charcoal-950/40 py-10 text-center">
            <p className="text-sm font-medium text-slate-300">No projects created yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Connect Supabase and create your first container optimization project.
            </p>
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}
