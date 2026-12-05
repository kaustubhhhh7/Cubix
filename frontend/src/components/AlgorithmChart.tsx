import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface AlgorithmMetricPoint {
  algorithm: string;
  utilization: number;
  runtimeMs: number;
}

interface AlgorithmChartProps {
  data: AlgorithmMetricPoint[];
}

export function AlgorithmChart({ data }: AlgorithmChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-charcoal-700 bg-charcoal-950/50 px-6 text-center">
        <p className="text-sm font-medium text-slate-300">No Optimization Runs Recorded</p>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          Algorithm performance metrics (space utilization % and execution time) will populate here
          once Phase 2 packing solvers execute against real container and object datasets.
        </p>
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#1b2430" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="algorithm"
            stroke="#64748b"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#64748b"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            unit="%"
            domain={[0, 100]}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#11161d',
              borderColor: '#263242',
              borderRadius: '8px',
              color: '#e2e8f0',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="utilization" name="Space Utilization (%)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
