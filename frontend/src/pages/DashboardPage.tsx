import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  FolderKanban,
  Gauge,
  PackageCheck,
  Plus,
} from 'lucide-react';
import { AlgorithmChart, type AlgorithmMetricPoint } from '../components/AlgorithmChart';
import { SchemaAlert } from '../components/SchemaAlert';
import { SectionCard } from '../components/SectionCard';
import { StatCard } from '../components/StatCard';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge, statusToTone } from '../components/ui/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import {
  createProject,
  fetchDashboardStats,
  isSchemaMissingError,
  type DashboardStats,
} from '../services/cubixDb';

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Operations Officer';

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    fetchDashboardStats(user.id)
      .then((data) => {
        if (!active) return;
        setStats(data);
        setSchemaMissing(false);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (isSchemaMissingError(err)) setSchemaMissing(true);
        else setError(err instanceof Error ? err.message : 'Failed to load dashboard statistics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const algorithmOverviewData: AlgorithmMetricPoint[] = useMemo(() => {
    if (!stats || stats.recentResults.length === 0) return [];
    const grouped = new Map<string, { totalUtil: number; totalTime: number; count: number }>();
    for (const r of stats.recentResults) {
      const key = r.algorithm.toUpperCase();
      const prev = grouped.get(key) ?? { totalUtil: 0, totalTime: 0, count: 0 };
      grouped.set(key, {
        totalUtil: prev.totalUtil + Number(r.space_utilization),
        totalTime: prev.totalTime + Number(r.execution_time_ms),
        count: prev.count + 1,
      });
    }
    return Array.from(grouped.entries()).map(([algorithm, agg]) => ({
      algorithm,
      utilization: Number((agg.totalUtil / agg.count).toFixed(1)),
      runtimeMs: Number((agg.totalTime / agg.count).toFixed(2)),
    }));
  }, [stats]);

  const handleQuickCreate = async () => {
    if (!user || creating) return;
    setCreating(true);
    setError(null);
    try {
      const created = await createProject(
        user.id,
        `Shipment Plan ${new Date().toLocaleDateString()}`
      );
      navigate(`/workspace/${created.id}`);
    } catch (err) {
      if (isSchemaMissingError(err)) setSchemaMissing(true);
      else setError(err instanceof Error ? err.message : 'Could not create project.');
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {schemaMissing && <SchemaAlert />}

      {error && (
        <div className="rounded-lg border border-[#C77D62]/40 bg-[#F5E1D5] p-4 text-xs text-[#8F4C36]">
          {error}
        </div>
      )}

      <PageHeader
        title={`Welcome, ${displayName}`}
        description="Public-sector freight container loading summary, project registry, and solver utilization."
        action={
          <Button onClick={() => void handleQuickCreate()} disabled={creating || schemaMissing}>
            <Plus className="h-4 w-4" />
            <span>{creating ? 'Creating...' : 'Create New Project'}</span>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Projects"
          value={loading ? '—' : (stats?.totalProjects ?? 0)}
          hint="Registered optimization plans"
          icon={FolderKanban}
          tone="sage"
        />
        <StatCard
          label="Total Containers"
          value={loading ? '—' : (stats?.totalContainers ?? 0)}
          hint="Configured container specs"
          icon={Box}
          tone="blue"
        />
        <StatCard
          label="Objects Packed"
          value={loading ? '—' : (stats?.totalObjectsPacked ?? 0)}
          hint="Verified cargo placements"
          icon={PackageCheck}
          tone="peach"
        />
        <StatCard
          label="Average Space Utilization"
          value={
            loading || stats?.avgSpaceUtilization == null
              ? '—'
              : `${stats.avgSpaceUtilization.toFixed(1)}%`
          }
          hint="Mean volume efficiency"
          icon={Gauge}
          tone="yellow"
        />
      </div>

      <SectionCard
        title="Algorithm Performance"
        description="Average space utilization (%) across executed packing solvers"
        action={
          <Link
            to="/results"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#334B5E] hover:text-[#426B62]"
          >
            <span>Full report</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        <AlgorithmChart data={algorithmOverviewData} />
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Recent Projects"
          description="Open an active shipment record in the Packing Workspace"
          action={
            <Link
              to="/projects"
              className="text-xs font-medium text-[#334B5E] hover:text-[#426B62]"
            >
              View registry
            </Link>
          }
        >
          {loading ? (
            <p className="py-10 text-center text-xs text-[#718087]">Loading projects...</p>
          ) : !stats || stats.recentProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects recorded"
              description="Create a new project to configure container dimensions and cargo manifests."
            />
          ) : (
            <div className="divide-y divide-[#E5E7E2]">
              {stats.recentProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-[#263640]">{proj.name}</p>
                      <StatusBadge label={proj.status} tone={statusToTone(proj.status)} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#718087]">
                      {proj.containers
                        ? `${proj.containers.length} × ${proj.containers.width} × ${proj.containers.height} ${proj.containers.unit} • ${proj.containers.max_weight} ${proj.containers.weight_unit}`
                        : 'Container not configured'}
                    </p>
                  </div>
                  <Link
                    to={`/workspace/${proj.id}`}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#E5E7E2] bg-[#DCE8F2]/60 px-3 text-xs font-medium text-[#334B5E] transition-colors hover:bg-[#DCE8F2]"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Recent Optimization Activity"
          description="Latest solver executions stored in Supabase"
          action={
            <Link
              to="/results"
              className="text-xs font-medium text-[#334B5E] hover:text-[#426B62]"
            >
              View history
            </Link>
          }
        >
          {loading ? (
            <p className="py-10 text-center text-xs text-[#718087]">Loading activity...</p>
          ) : !stats || stats.recentResults.length === 0 ? (
            <EmptyState
              icon={Gauge}
              title="No optimization runs yet"
              description="Execute FFD, BFD, Greedy, or Backtracking in the Packing Workspace to record results."
            />
          ) : (
            <div className="divide-y divide-[#E5E7E2]">
              {stats.recentResults.map((res) => (
                <div
                  key={res.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-[#263640] uppercase">
                      {res.algorithm}
                    </p>
                    <p className="mt-0.5 text-xs text-[#718087]">
                      {res.packed_count} packed • {res.unpacked_count} unpacked •{' '}
                      {Number(res.execution_time_ms).toFixed(2)} ms
                    </p>
                  </div>
                  <StatusBadge
                    label={`${Number(res.space_utilization).toFixed(1)}% vol`}
                    tone={res.unpacked_count > 0 ? 'peach' : 'sage'}
                  />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
