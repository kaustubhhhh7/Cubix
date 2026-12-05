import { Box } from 'lucide-react';
import { PlaceholderBanner } from '../components/PlaceholderBanner';
import { SectionCard } from '../components/SectionCard';

export function ContainerSetupPage() {
  return (
    <div className="space-y-6">
      <PlaceholderBanner
        title="Container Configuration Builder"
        description="Define custom 3D container dimensions (L × W × H), maximum payload weight, and standard ISO shipping container templates."
      />

      <SectionCard
        title="Container Specifications"
        description="Length, width, height, and structural weight limits"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['Length (cm)', 'Width (cm)', 'Height (cm)', 'Max Weight (kg)'].map((field) => (
            <div
              key={field}
              className="rounded-lg border border-charcoal-700 bg-charcoal-950/60 p-4"
            >
              <p className="text-xs font-medium text-slate-400">{field}</p>
              <p className="mt-2 text-sm text-slate-500">Input form wired in Phase 2</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-center justify-center rounded-lg border border-dashed border-charcoal-700 bg-charcoal-950/40 py-10 text-center">
          <Box className="mb-2 h-7 w-7 text-slate-600" />
          <p className="text-xs text-slate-400">
            Saved containers and standard templates will be listed here.
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
