import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export default function DepartmentLogin() {
  const navigate = useNavigate();
  const { signIn, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Department login is unavailable because Supabase is not configured.');
      return;
    }

    setLoading(true);
    try {
      const result = await signIn(email.trim(), password);
      if (result.error) {
        setError('Invalid email or password. Please try again.');
        return;
      }

      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        await signOut();
        setError('We could not verify your account. Please sign in again.');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, department')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError || profile?.role !== 'department' || !profile.department) {
        await signOut();
        setError('This account is not linked to a department. Please contact the CityResolve administrator.');
        return;
      }

      navigate('/dashboard', { replace: true });
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/70 grid md:grid-cols-2">
        <section className="hidden md:flex flex-col justify-between bg-gradient-to-br from-slate-950 via-blue-950 to-blue-700 p-10 lg:p-12 text-white">
          <div>
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15"><Building2 size={26} /></span>
              <span>
                <span className="block text-2xl font-black tracking-tight">CityResolve</span>
                <span className="block text-[10px] font-bold tracking-[0.24em] text-blue-200">SMART CIVIC TECH</span>
              </span>
            </Link>
            <div className="mt-20">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold tracking-wide"><ShieldCheck size={15} /> OFFICIAL DEPARTMENT PORTAL</span>
              <h1 className="mt-7 text-4xl lg:text-5xl font-extrabold leading-tight">Together, let's build <span className="text-sky-300">better cities.</span></h1>
              <p className="mt-5 max-w-md leading-7 text-blue-100">Manage civic complaints assigned to your department, update resolution progress and keep citizens informed.</p>
            </div>
          </div>
          <p className="text-xs text-blue-200">Secure access for authorized CityResolve department officers.</p>
        </section>

        <section className="flex flex-col justify-center px-7 py-10 sm:px-12 lg:px-14">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-700"><ArrowLeft size={16} /> Back to CityResolve</Link>
          <div className="mb-8">
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700"><Building2 size={28} /></div>
            <p className="text-xs font-bold tracking-[0.18em] text-blue-700">DEPARTMENT ACCESS</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Officer sign in</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Use the official email and password provided by your administrator.</p>
          </div>

          {error && (
            <div role="alert" className="mb-5 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" /> <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="department-email" className="mb-2 block text-sm font-semibold text-slate-700">Official email address</label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="department-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="officer@city.gov" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100" />
              </div>
            </div>
            <div>
              <label htmlFor="department-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
              <div className="relative">
                <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input id="department-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-12 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-700 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Verifying account…' : 'Secure department login'}</button>
          </form>

          <div className="mt-7 flex gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
            <ShieldCheck size={19} className="shrink-0 text-blue-700" />
            <p className="text-xs leading-5 text-blue-900">This portal is restricted to authorized department officers. Your access is checked against your registered CityResolve profile.</p>
          </div>
          <p className="mt-7 text-center text-sm text-slate-500">Citizen? <Link to="/auth" className="font-semibold text-blue-700 hover:underline">Go to citizen login</Link></p>
        </section>
      </div>
    </main>
  );
}
