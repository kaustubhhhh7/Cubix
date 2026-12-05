import { FolderKanban, Plus } from 'lucide-react';
import { PlaceholderBanner } from '../components/PlaceholderBanner';
import { SectionCard } from '../components/SectionCard';

export function ProjectsPage() {
  return (
    <div className="space-y-6">
      <PlaceholderBanner
        title="Project CRUD & Persistence"
        description="Project creation, editing, and Supabase synchronization will be enabled once your Supabase credentials are configured and Phase 2 endpoints are wired."
      />

      <SectionCard
        title="Optimization Projects"
        description="Manage 3D container packing projects and saved configurations"
        action={
          <button
            type="button"
            disabled
            className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-electric-600/50 px-3 py-1.5 text-xs font-semibold text-white/70"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Project
          </button>
        }
      >
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-charcoal-700 bg-charcoal-950/50 py-14 text-center">
          <FolderKanban className="mb-3 h-8 w-8 text-slate-600" />
          <p className="text-sm font-medium text-slate-300">Project list is empty</p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Projects will appear here with container assignments, object counts, and latest space
            utilization scores.
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
