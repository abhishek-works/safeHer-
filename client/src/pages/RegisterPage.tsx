import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { api } from '../services/api';
import { SafeHerBrandLogo } from '../components/BrandIcons';
import { Shield, Lock, Mail, User, Phone, ArrowRight, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const validateForm = () => {
    const errors: { [key: string]: string } = {};

    if (!name.trim()) {
      errors.name = 'Full name is required';
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Valid email address is required';
    }

    if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
      errors.phone = 'Valid 10-digit phone number is required';
    }

    if (!password || password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateForm()) return;

    setLoading(true);
    try {
      // Backend creates account with WOMAN role as the single self-registration path
      const res = await api.register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        role: 'WOMAN'
      });

      if (res.success) {
        setSuccess(true);
        // Automatically authenticate and route to Woman Shield
        await login(email.trim().toLowerCase(), password);
        setTimeout(() => navigate('/'), 1200);
      }
    } catch (err: any) {
      setFormError(err.message || 'Registration failed. Please check details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <SafeHerBrandLogo size={48} className="mx-auto" />
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Create SafeHer Account
          </h1>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Enroll for 24/7 Mobile Shield, AI Surveillance &amp; Verified CAD Emergency Dispatch
          </p>
        </div>

        {formError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {success && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Account successfully created! Logging in to your security shield...</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setFieldErrors({ ...fieldErrors, name: '' }); }}
                required
                placeholder="e.g. Aditi Yadav"
                className={`w-full pl-9 pr-3.5 py-2 rounded-lg border text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                  fieldErrors.name ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                }`}
              />
            </div>
            {fieldErrors.name && (
              <p className="text-[11px] text-red-600 mt-0.5">{fieldErrors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setFieldErrors({ ...fieldErrors, email: '' }); }}
                  required
                  placeholder="aditi@example.com"
                  className={`w-full pl-9 pr-3.5 py-2 rounded-lg border text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                    fieldErrors.email ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] text-red-600 mt-0.5">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  id="reg-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setFieldErrors({ ...fieldErrors, phone: '' }); }}
                  required
                  placeholder="+91 98765 43210"
                  className={`w-full pl-9 pr-3.5 py-2 rounded-lg border text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                    fieldErrors.phone ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                  }`}
                />
              </div>
              {fieldErrors.phone && (
                <p className="text-[11px] text-red-600 mt-0.5">{fieldErrors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label htmlFor="reg-pass" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  id="reg-pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFieldErrors({ ...fieldErrors, password: '' }); }}
                  required
                  placeholder="Min 8 characters"
                  className={`w-full pl-9 pr-10 py-2 rounded-lg border text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                    fieldErrors.password ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] text-red-600 mt-0.5">{fieldErrors.password}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-slate-700">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors({ ...fieldErrors, confirmPassword: '' }); }}
                  required
                  placeholder="Re-enter password"
                  className={`w-full pl-9 pr-3.5 py-2 rounded-lg border text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                    fieldErrors.confirmPassword ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                  }`}
                />
              </div>
              {fieldErrors.confirmPassword && (
                <p className="text-[11px] text-red-600 mt-0.5">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          {/* Institutional Provisioning Notice */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600 leading-normal">
            <span className="font-semibold text-slate-800">Public Safety Notice:</span> Police, Family, and Admin accounts are provisioned by an administrator. This registration enrolls your personal Woman Shield profile with verified 24/7 CAD dispatch.
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs transition shadow-sm flex items-center justify-center gap-2 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                Complete Registration &amp; Sign In
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Link to Login */}
        <div className="text-center pt-1 text-xs text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-700 hover:text-blue-800 font-semibold underline">
            Sign In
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
