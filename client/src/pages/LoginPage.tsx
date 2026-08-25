import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { SafeHerBrandLogo, WomanPersonaIcon, PolicePersonaIcon, FamilyPersonaIcon, AdminPersonaIcon } from '../components/BrandIcons';
import { Shield, Lock, Mail, ArrowRight, Eye, EyeOff, CheckCircle, Loader2 } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('aditi@safeher.local');
  const [password, setPassword] = useState('AditiSafe2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (loginEmail: string, loginPass: string) => {
    setError(null);
    setLoading(true);
    try {
      await login(loginEmail, loginPass);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Unable to authenticate. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLogin(email, password);
  };

  const handleQuickDemoAccess = async (role: 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN') => {
    const creds = {
      WOMAN: { email: 'aditi@safeher.local', pass: 'AditiSafe2026!', route: '/' },
      POLICE: { email: 'inspector.sharma@police.gov.in', pass: 'PoliceDuty2026!', route: '/police/dashboard' },
      FAMILY: { email: 'rajesh.father@family.local', pass: 'FamilySafe2026!', route: '/family/dashboard' },
      ADMIN: { email: 'admin@safeher.local', pass: 'AdminSecret2026!', route: '/admin' }
    }[role];

    setEmail(creds.email);
    setPassword(creds.pass);
    setError(null);
    setLoading(true);

    try {
      await login(creds.email, creds.pass);
      navigate(creds.route);
    } catch (err: any) {
      setError(err.message || 'Demo login failed. Please ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <SafeHerBrandLogo size={48} className="mx-auto" />
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Sign In to SafeHer
          </h1>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Public Safety &amp; CAD Emergency Dispatch Platform
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
            {error}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email-input" className="block text-xs font-semibold text-slate-700">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@example.com"
                className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password-input" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <a
                href="#forgot"
                onClick={(e) => { e.preventDefault(); alert('For demo accounts, use the Quick Demo Access buttons below or contact system administrator.'); }}
                className="text-[11px] text-blue-700 hover:text-blue-800 font-medium"
              >
                Forgot password?
              </a>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••••••"
                className="w-full pl-9 pr-10 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition shadow-sm flex items-center justify-center gap-2 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Authenticating...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Access Section (All 4 Roles) */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Quick Demo Access
            </h3>
            <span className="text-[10px] text-slate-500 font-medium">1-Click Auto-Login</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Woman Demo */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoAccess('WOMAN')}
              className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition flex flex-col justify-between group"
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 group-hover:text-blue-700">
                <WomanPersonaIcon className="w-3.5 h-3.5 text-blue-700" />
                <span>Woman (Aditi)</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono mt-1 truncate">
                aditi@safeher.local
              </span>
            </button>

            {/* Police Demo */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoAccess('POLICE')}
              className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition flex flex-col justify-between group"
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 group-hover:text-blue-700">
                <PolicePersonaIcon className="w-3.5 h-3.5 text-blue-700" />
                <span>Police Officer</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono mt-1 truncate">
                inspector.sharma@...
              </span>
            </button>

            {/* Family Demo */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoAccess('FAMILY')}
              className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition flex flex-col justify-between group"
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 group-hover:text-blue-700">
                <FamilyPersonaIcon className="w-3.5 h-3.5 text-blue-700" />
                <span>Family Contact</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono mt-1 truncate">
                rajesh.father@...
              </span>
            </button>

            {/* Admin Demo */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoAccess('ADMIN')}
              className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-left transition flex flex-col justify-between group"
            >
              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 group-hover:text-blue-700">
                <AdminPersonaIcon className="w-3.5 h-3.5 text-blue-700" />
                <span>System Admin</span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono mt-1 truncate">
                admin@safeher.local
              </span>
            </button>
          </div>
        </div>

        {/* Link to Register */}
        <div className="text-center pt-1 text-xs text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-blue-700 hover:text-blue-800 font-semibold underline">
            Sign Up
          </Link>
        </div>

        {/* Institutional Trust Line */}
        <div className="text-[11px] text-slate-400 text-center leading-normal pt-2 border-t border-slate-100">
          Your data is encrypted and only shared with authorized responders.
        </div>
      </div>
    </div>
  );
};
