import { AlertTriangle } from 'lucide-react';

interface SchemaAlertProps {
  message?: string;
}

export function SchemaAlert({ message }: SchemaAlertProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#D99B65]/40 bg-[#F3EDCF]/70 p-4 text-xs text-[#263640]">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#8F6523]" />
      <div className="space-y-1">
        <p className="font-semibold text-[#263640]">Supabase Database Schema Not Applied</p>
        <p className="text-[#718087]">
          {message ??
            'The required tables (profiles, containers, optimization_projects, objects, optimization_results, object_placements) were not found in your Supabase database.'}
        </p>
        <p className="text-[#718087]">
          Open your Supabase Dashboard → <strong>SQL Editor</strong> and execute{' '}
          <code className="rounded border border-[#E5E7E2] bg-white px-1.5 py-0.5 text-[#263640]">
            supabase/migrations/20261206000001_initial_schema.sql
          </code>
          .
        </p>
      </div>
    </div>
  );
}
