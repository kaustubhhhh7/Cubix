import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GitCompareArrows } from 'lucide-react';
import { SchemaAlert } from '../components/SchemaAlert';
import { SectionCard } from '../components/SectionCard';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import {
  isSchemaMissingError,
  listOptimizationResults,
  listProjects,
} from '../services/cubixDb';
import type { OptimizationProject, SavedOptimizationResult } from '../types';

export function ResultsComparisonPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<OptimizationProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [results, setResults] = useState<SavedOptimizationResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<SavedOptimizationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);

    Promise.all([
      listProjects(user.id),
      listOptimizationResults(user.id, selectedProjectId === 'all' ? undefined : selectedProjectId),
    ])
      .then(([projList, resList]) => {
        if (!active) return;
        setProjects(projList);
        setResults(resList);
        setSelectedResult(resList[0] ?? null);
        setSchemaMissing(false);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (isSchemaMissingError(err)) setSchemaMissing(true);
        else setError(err instanceof Error ? err.message : 'Failed to load optimization results.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, selectedProjectId]);

  const comparisonData = useMemo(() => {
    const latestByAlgo = new Map<string, SavedOptimizationResult>();
    for (const r of results) {
      if (!latestByAlgo.has(r.algorithm)) {
        latestByAlgo.set(r.algorithm, r);
      }
    }
    return ['ffd', 'bfd', 'greedy', 'backtracking']
      .filter((algo) => latestByAlgo.has(algo))
      .map((algo) => {
        const r = latestByAlgo.get(algo)!;
        return {
          algorithm: algo.toUpperCase(),
          spaceUtilization: Number(r.space_utilization),
          weightUtilization: Number(r.weight_utilization),
          executionTimeMs: Number(r.execution_time_ms),
          packed: r.packed_count,
          unpacked: r.unpacked_count,
        };
      });
  }, [results]);

  return (
    <div className="space-y-6">
      {schemaMissing && <SchemaAlert />}

      {error && (
        <div className="rounded-lg border border-[#C77D62]/40 bg-[#F5E1D5] p-4 text-xs text-[#8F4C36]">
          {error}
        </div>
      )}

      <PageHeader
        title="Statistical Results & Comparison"
        description="Compare FFD, BFD, Greedy, and Backtracking performance from saved Supabase records."
        action={
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="h-9 rounded-md border border-[#E5E7E2] bg-white px-3 text-xs font-medium text-[#263640] focus:border-[#426B62] focus:outline-none"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        }
      />

      {loading ? (
        <p className="py-12 text-center text-xs text-[#718087]">Loading optimization results...</p>
      ) : results.length === 0 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="No optimization results saved yet"
          description="Open a project in the Packing Workspace and click Compare Algorithms to benchmark all four solvers."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard
              title="Space & Weight Utilization (%)"
              description="Sage green for space utilization • Muted yellow for weight utilization"
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#E5E7E2" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="algorithm"
                      stroke="#718087"
                      fontSize={12}
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7E2' }}
                    />
                    <YAxis
                      stroke="#718087"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      domain={[0, 100]}
                      unit="%"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5E7E2',
                        borderRadius: '6px',
                        color: '#263640',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="spaceUtilization"
                      name="Space Util (%)"
                      fill="#426B62"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="weightUtilization"
                      name="Weight Util (%)"
                      fill="#D99B65"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>

            <SectionCard
              title="Execution Time (ms) & Object Counts"
              description="Slate blue for execution time • Muted teal for packed • Terracotta for unpacked"
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#E5E7E2" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="algorithm"
                      stroke="#718087"
                      fontSize={12}
                      tickLine={false}
                      axisLine={{ stroke: '#E5E7E2' }}
                    />
                    <YAxis
                      stroke="#718087"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5E7E2',
                        borderRadius: '6px',
                        color: '#263640',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="packed" name="Packed" fill="#6E9D96" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="unpacked" name="Unpacked" fill="#C77D62" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="executionTimeMs"
                      name="Runtime (ms)"
                      fill="#334B5E"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>
          </div>

          <SectionCard
            title="Optimization History"
            description="Select any record to inspect its individual 3D cargo placements"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7E2] bg-[#F0F2EF]/60 text-[#718087]">
                    <th className="px-3 py-2.5">Algorithm</th>
                    <th className="px-3 py-2.5">Space Utilization</th>
                    <th className="px-3 py-2.5">Weight Utilization</th>
                    <th className="px-3 py-2.5">Packed</th>
                    <th className="px-3 py-2.5">Unpacked</th>
                    <th className="px-3 py-2.5">Execution Time</th>
                    <th className="px-3 py-2.5">Recorded</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7E2]">
                  {results.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedResult(r)}
                      className={`cursor-pointer transition-colors hover:bg-[#F8F7F2] ${
                        selectedResult?.id === r.id ? 'bg-[#DDEBE2]/45' : ''
                      }`}
                    >
                      <td className="px-3 py-3 font-semibold text-[#334B5E] uppercase">
                        {r.algorithm}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          label={`${Number(r.space_utilization).toFixed(2)}%`}
                          tone="sage"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          label={`${Number(r.weight_utilization).toFixed(2)}%`}
                          tone="yellow"
                        />
                      </td>
                      <td className="px-3 py-3 font-medium text-[#426B62]">{r.packed_count}</td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          label={String(r.unpacked_count)}
                          tone={r.unpacked_count > 0 ? 'peach' : 'neutral'}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge
                          label={`${Number(r.execution_time_ms).toFixed(2)} ms`}
                          tone="blue"
                        />
                      </td>
                      <td className="px-3 py-3 text-[#718087]">
                        {new Date(r.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          {selectedResult && (
            <SectionCard
              title={`Placement Manifest (${selectedResult.algorithm.toUpperCase()})`}
              description="Verified 3D coordinates (cm), dimensions, and orientations"
            >
              {!selectedResult.object_placements || selectedResult.object_placements.length === 0 ? (
                <p className="text-xs text-[#718087]">
                  No packed placements recorded for this run.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E7E2] bg-[#F0F2EF]/60 text-[#718087]">
                        <th className="px-3 py-2">Step</th>
                        <th className="px-3 py-2">Object ID</th>
                        <th className="px-3 py-2">Instance</th>
                        <th className="px-3 py-2">Coordinates (X, Y, Z)</th>
                        <th className="px-3 py-2">Dimensions (cm)</th>
                        <th className="px-3 py-2">Rotation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7E2]">
                      {selectedResult.object_placements.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 text-[#718087]">{p.step_order + 1}</td>
                          <td className="px-3 py-2 font-mono text-[#263640]">
                            {p.object_id.slice(0, 8)}…
                          </td>
                          <td className="px-3 py-2 text-[#263640]">#{p.instance_index + 1}</td>
                          <td className="px-3 py-2 text-[#263640]">
                            ({p.pos_x}, {p.pos_y}, {p.pos_z})
                          </td>
                          <td className="px-3 py-2 text-[#263640]">
                            {p.dim_x} × {p.dim_y} × {p.dim_z}
                          </td>
                          <td className="px-3 py-2 font-medium text-[#426B62]">{p.rotation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>
          )}
        </>
      )}
    </div>
  );
}
