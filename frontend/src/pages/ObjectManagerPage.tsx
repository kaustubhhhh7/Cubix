import { Package } from 'lucide-react';
import { PlaceholderBanner } from '../components/PlaceholderBanner';
import { SectionCard } from '../components/SectionCard';

export function ObjectManagerPage() {
  return (
    <div className="space-y-6">
      <PlaceholderBanner
        title="3D Object & SKU Inventory"
        description="Add objects with dimensions, weight, quantity, 6-axis rotation allowance, fragility flags, and stacking weight limits."
      />

      <SectionCard
        title="Packable Objects"
        description="SKU catalog for the active optimization project"
      >
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-charcoal-700 bg-charcoal-950/50 py-14 text-center">
          <Package className="mb-3 h-8 w-8 text-slate-600" />
          <p className="text-sm font-medium text-slate-300">No objects registered</p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Object creation, CSV import, and per-item constraint validation will be enabled in Phase
            2.
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
