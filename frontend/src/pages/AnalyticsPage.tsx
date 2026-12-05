import { AlgorithmChart } from '../components/AlgorithmChart';
import { PlaceholderBanner } from '../components/PlaceholderBanner';
import { SectionCard } from '../components/SectionCard';

export function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <PlaceholderBanner
        title="Optimization Analytics & Telemetry"
        description="Historical utilization trends, unpacked reason breakdowns, and container efficiency reports will populate from real optimization_results records."
      />

      <SectionCard
        title="Space Utilization by Algorithm"
        description="Aggregated across completed optimization runs"
      >
        <AlgorithmChart data={[]} />
      </SectionCard>
    </div>
  );
}
