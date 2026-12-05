import { CheckCircle2, XCircle } from 'lucide-react';
import { SectionCard } from '../components/SectionCard';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../services/supabase';

export function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <SectionCard
        title="Environment & Integration Status"
        description="Frontend configuration checks (publishable keys only)"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-charcoal-700 bg-charcoal-950/60 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-200">Supabase Client</p>
              <p className="text-xs text-slate-500">
                Requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
              </p>
            </div>
            {isSupabaseConfigured ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                <XCircle className="h-4 w-4" />
                Not Configured
              </span>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border border-charcoal-700 bg-charcoal-950/60 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-200">Authenticated Session</p>
              <p className="text-xs text-slate-500">
                {user ? `Signed in as ${user.email}` : 'No active user session'}
              </p>
            </div>
            <span className="rounded bg-charcoal-800 px-2.5 py-1 text-xs text-slate-300">
              {user ? 'Active' : 'Guest'}
            </span>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
