import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail } from 'lucide-react';
import { Button } from '../components/ui/Button';
import cubixLogo from '../components/ui/Cubix Intelligent Storage Logo.png';
import { isSupabaseConfigured, supabase } from '../services/supabase';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.');
      return;
    }

    setSubmitting(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    navigate('/');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F2] px-4">
      <div className="w-full max-w-md rounded-lg border border-[#E5E7E2] bg-white p-7">
        <div className="mb-6 flex flex-col items-start gap-2 border-b border-[#E5E7E2] pb-5">
          <img
            src={cubixLogo}
            alt="Cubix"
            className="h-16 w-auto object-contain"
          />
          <p className="text-xs text-[#718087]">Sign in to your Container &amp; Cargo Optimization Portal</p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 flex items-start gap-2.5 rounded-md border border-[#D99B65]/40 bg-[#F3EDCF]/70 p-3 text-xs text-[#263640]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8F6523]" />
            <span>Supabase environment variables are not configured in frontend/.env.</span>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-md border border-[#C77D62]/40 bg-[#F5E1D5] p-3 text-xs text-[#8F4C36]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#718087]">Official Email</label>
            <div className="relative">
              <Mail className="absolute top-2.5 left-3 h-4 w-4 text-[#718087]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operations@logistics.gov"
                className="h-9 w-full rounded-md border border-[#E5E7E2] bg-white pr-3 pl-9 text-sm text-[#263640] placeholder:text-[#929C9F] focus:border-[#426B62] focus:ring-2 focus:ring-[#DDEBE2] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#718087]">Password</label>
            <div className="relative">
              <Lock className="absolute top-2.5 left-3 h-4 w-4 text-[#718087]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-9 w-full rounded-md border border-[#E5E7E2] bg-white pr-3 pl-9 text-sm text-[#263640] placeholder:text-[#929C9F] focus:border-[#426B62] focus:ring-2 focus:ring-[#DDEBE2] focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[#E5E7E2] pt-4 text-xs text-[#718087]">
          <span>
            New user?{' '}
            <Link to="/register" className="font-medium text-[#334B5E] hover:text-[#426B62]">
              Create an account
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
