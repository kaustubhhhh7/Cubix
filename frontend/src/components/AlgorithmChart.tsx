import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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

const PASTEL_BAR_COLORS = ['#426B62', '#334B5E', '#C77D62', '#D99B65'];

export function AlgorithmChart({ data }: AlgorithmChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-60 flex-col items-center justify-center rounded-md border border-dashed border-[#E5E7E2] bg-[#F8F7F2] px-6 text-center">
        <p className="text-sm font-medium text-[#263640]">No optimization runs recorded</p>
        <p className="mt-1 max-w-md text-xs text-[#718087]">
          Algorithm utilization metrics will appear here once you execute a solver in the Packing
          Workspace.
        </p>
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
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
            unit="%"
            domain={[0, 100]}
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
          <Bar dataKey="utilization" name="Avg Space Utilization (%)" radius={[4, 4, 0, 0]}>
            {data.map((entry, idx) => (
              <Cell
                key={entry.algorithm}
                fill={PASTEL_BAR_COLORS[idx % PASTEL_BAR_COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
