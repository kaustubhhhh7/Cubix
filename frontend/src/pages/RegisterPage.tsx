import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User } from 'lucide-react';
import { Button } from '../components/ui/Button';
import cubixLogo from '../components/ui/Cubix Intelligent Storage Logo.png';
import { supabase } from '../services/supabase';

export function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabase) {
      setError('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY first.');
      return;
    }

    setSubmitting(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      navigate('/');
    } else {
      setMessage('Registration submitted. Check your inbox to confirm your email address.');
    }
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
          <p className="text-xs text-[#718087]">Create an account for logistics optimization access</p>
        </div>

        {error && (
          <div className="mb-4 rounded-md border border-[#C77D62]/40 bg-[#F5E1D5] p-3 text-xs text-[#8F4C36]">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-4 rounded-md border border-[#426B62]/30 bg-[#DDEBE2] p-3 text-xs text-[#426B62]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#718087]">Full Name</label>
            <div className="relative">
              <User className="absolute top-2.5 left-3 h-4 w-4 text-[#718087]" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Rivera"
                className="h-9 w-full rounded-md border border-[#E5E7E2] bg-white pr-3 pl-9 text-sm text-[#263640] placeholder:text-[#929C9F] focus:border-[#426B62] focus:ring-2 focus:ring-[#DDEBE2] focus:outline-none"
              />
            </div>
          </div>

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
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="h-9 w-full rounded-md border border-[#E5E7E2] bg-white pr-3 pl-9 text-sm text-[#263640] placeholder:text-[#929C9F] focus:border-[#426B62] focus:ring-2 focus:ring-[#DDEBE2] focus:outline-none"
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-[#E5E7E2] pt-4 text-xs text-[#718087]">
          <span>
            Already registered?{' '}
            <Link to="/login" className="font-medium text-[#334B5E] hover:text-[#426B62]">
              Sign in
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
