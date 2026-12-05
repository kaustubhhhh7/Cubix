import { GitCompareArrows } from 'lucide-react';
import { PlaceholderBanner } from '../components/PlaceholderBanner';
import { SectionCard } from '../components/SectionCard';

const algorithms = [
  {
    id: 'FFD',
    name: 'First Fit Decreasing',
    detail: 'Sorts items by volume/dimension descending and places into the first valid 3D anchor.',
  },
  {
    id: 'BFD',
    name: 'Best Fit Decreasing',
    detail: 'Selects the placement minimizing leftover residual volume or wasted bounding space.',
  },
  {
    id: 'Greedy',
    name: 'Greedy Heuristic',
    detail: 'Scores candidate extreme points by support area, height, and priority.',
  },
  {
    id: 'Backtracking',
    name: 'Backtracking Search',
    detail: 'Explores exact placement permutations with pruning for high-density small-N batches.',
  },
];

export function AlgorithmComparisonPage() {
  return (
    <div className="space-y-6">
      <PlaceholderBanner
        title="Algorithm Benchmarking Suite"
        description="Side-by-side comparison of space utilization, weight balance, unpacked items, and execution time will activate in Phase 2."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {algorithms.map((algo) => (
          <SectionCard key={algo.id} title={`${algo.name} (${algo.id})`} description={algo.detail}>
            <div className="flex items-center justify-between rounded-lg border border-charcoal-700 bg-charcoal-950/60 px-4 py-3 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <GitCompareArrows className="h-4 w-4 text-cyan-400" />
                Solver Status
              </span>
              <span className="rounded bg-charcoal-800 px-2 py-0.5 font-medium text-slate-300">
                Phase 2
              </span>
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
