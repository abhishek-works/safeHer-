import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useSocket } from '../socket/socketContext';
import { SafeHerBrandLogo, WomanPersonaIcon, PolicePersonaIcon, FamilyPersonaIcon, AdminPersonaIcon } from './BrandIcons';
import { Map, LogOut, Menu, X, ChevronDown, User, Shield, Check, Loader2 } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, role, loading, logout, switchPersona } = useAuth();
  const { isConnected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [personaDropdownOpen, setPersonaDropdownOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setPersonaDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handlePersonaSelect = async (targetRole: 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN') => {
    setPersonaDropdownOpen(false);
    if (role === targetRole) return;

    setSwitchingRole(true);
    const targetRoute = {
      WOMAN: '/',
      POLICE: '/police/dashboard',
      FAMILY: '/family/dashboard',
      ADMIN: '/admin'
    }[targetRole];

    try {
      await switchPersona(targetRole);
      navigate(targetRoute);
    } catch (err) {
      console.error('Failed to switch persona:', err);
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleNavClick = async (e: React.MouseEvent, path: string, requiredRole?: 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN') => {
    e.preventDefault();
    setMobileMenuOpen(false);

    if (requiredRole && role !== requiredRole && role !== 'ADMIN') {
      setSwitchingRole(true);
      try {
        await switchPersona(requiredRole);
        navigate(path);
      } catch (err) {
        console.error('Role transition error:', err);
        navigate(path);
      } finally {
        setSwitchingRole(false);
      }
    } else {
      navigate(path);
    }
  };

  const isCurrent = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-sm">
      {/* Top Emergency Advisory Bar (Institutional sub-header) */}
      <div className="bg-slate-900 text-slate-300 text-[11px] px-4 py-1 flex items-center justify-between font-medium">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
            National Women Safety Surveillance &amp; CAD Emergency Dispatch Portal
          </span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-[10px] font-mono">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
              {isConnected ? 'CAD Gateway Connected' : 'Connecting to Server...'}
            </span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400 font-mono text-[10px]">Toll-Free SOS: 112 / 1091</span>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Official Brand Identity */}
          <Link to="/" className="flex items-center gap-3 group focus:outline-none">
            <SafeHerBrandLogo size={36} />
            <div className="flex flex-col">
              <span className="font-bold text-lg text-slate-900 tracking-tight leading-none group-hover:text-blue-700 transition">
                SafeHer
              </span>
              <span className="text-[11px] text-slate-500 font-medium tracking-normal mt-0.5">
                Public Safety Platform
              </span>
            </div>
          </Link>

          {/* Center: Primary Section Navigation */}
          {user && (
            <nav className="hidden lg:flex items-center gap-1">
              <a
                href="/"
                onClick={(e) => handleNavClick(e, '/', 'WOMAN')}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition flex items-center gap-1.5 ${
                  isCurrent('/')
                    ? 'text-blue-700 font-semibold bg-blue-50 border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <WomanPersonaIcon className="w-4 h-4 text-slate-500" />
                Woman Shield
              </a>

              <a
                href="/police/dashboard"
                onClick={(e) => handleNavClick(e, '/police/dashboard', 'POLICE')}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition flex items-center gap-1.5 ${
                  isCurrent('/police/dashboard')
                    ? 'text-blue-700 font-semibold bg-blue-50 border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <PolicePersonaIcon className="w-4 h-4 text-slate-500" />
                Police CAD Console
              </a>

              <a
                href="/family/dashboard"
                onClick={(e) => handleNavClick(e, '/family/dashboard', 'FAMILY')}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition flex items-center gap-1.5 ${
                  isCurrent('/family/dashboard')
                    ? 'text-blue-700 font-semibold bg-blue-50 border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <FamilyPersonaIcon className="w-4 h-4 text-slate-500" />
                Family Portal
              </a>

              <a
                href="/safemap"
                onClick={(e) => handleNavClick(e, '/safemap')}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition flex items-center gap-1.5 ${
                  isCurrent('/safemap')
                    ? 'text-blue-700 font-semibold bg-blue-50 border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Map className="w-4 h-4 text-slate-500" />
                SafeMap Navigation
              </a>

              <a
                href="/admin"
                onClick={(e) => handleNavClick(e, '/admin', 'ADMIN')}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition flex items-center gap-1.5 ${
                  isCurrent('/admin')
                    ? 'text-blue-700 font-semibold bg-blue-50 border border-blue-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <AdminPersonaIcon className="w-4 h-4 text-slate-500" />
                Admin &amp; Simulation
              </a>
            </nav>
          )}

          {/* Right: Persona Dropdown & Authentication */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Persona Switcher Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                disabled={switchingRole || loading}
                onClick={() => setPersonaDropdownOpen(!personaDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
              >
                {switchingRole || loading ? (
                  <Loader2 className="w-3.5 h-3.5 text-blue-700 animate-spin" />
                ) : (
                  <User className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>
                  Role: <strong className="text-slate-900">{role || 'Select Role'}</strong>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {personaDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-slate-200 py-1.5 z-50 text-xs">
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                    Switch Test Persona
                  </div>

                  <button
                    onClick={() => handlePersonaSelect('WOMAN')}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 ${role === 'WOMAN' ? 'font-bold text-blue-700 bg-blue-50/50' : 'text-slate-700'}`}
                  >
                    <span className="flex items-center gap-2">
                      <WomanPersonaIcon className="w-4 h-4 text-slate-500" />
                      Woman (Aditi)
                    </span>
                    {role === 'WOMAN' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                  </button>

                  <button
                    onClick={() => handlePersonaSelect('POLICE')}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 ${role === 'POLICE' ? 'font-bold text-blue-700 bg-blue-50/50' : 'text-slate-700'}`}
                  >
                    <span className="flex items-center gap-2">
                      <PolicePersonaIcon className="w-4 h-4 text-slate-500" />
                      Police Officer (Sharma)
                    </span>
                    {role === 'POLICE' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                  </button>

                  <button
                    onClick={() => handlePersonaSelect('FAMILY')}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 ${role === 'FAMILY' ? 'font-bold text-blue-700 bg-blue-50/50' : 'text-slate-700'}`}
                  >
                    <span className="flex items-center gap-2">
                      <FamilyPersonaIcon className="w-4 h-4 text-slate-500" />
                      Family Guardian (Rajesh)
                    </span>
                    {role === 'FAMILY' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                  </button>

                  <button
                    onClick={() => handlePersonaSelect('ADMIN')}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-50 ${role === 'ADMIN' ? 'font-bold text-blue-700 bg-blue-50/50' : 'text-slate-700'}`}
                  >
                    <span className="flex items-center gap-2">
                      <AdminPersonaIcon className="w-4 h-4 text-slate-500" />
                      System Admin
                    </span>
                    {role === 'ADMIN' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                  </button>
                </div>
              )}
            </div>

            {user ? (
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold transition flex items-center gap-1.5"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition shadow-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <div className="flex lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-1">
          <a
            href="/"
            onClick={(e) => handleNavClick(e, '/', 'WOMAN')}
            className="flex items-center gap-2 p-2 rounded-md text-sm text-slate-700 font-medium hover:bg-slate-50"
          >
            <WomanPersonaIcon className="w-4 h-4 text-slate-500" />
            Woman Shield
          </a>
          <a
            href="/police/dashboard"
            onClick={(e) => handleNavClick(e, '/police/dashboard', 'POLICE')}
            className="flex items-center gap-2 p-2 rounded-md text-sm text-slate-700 font-medium hover:bg-slate-50"
          >
            <PolicePersonaIcon className="w-4 h-4 text-slate-500" />
            Police CAD Console
          </a>
          <a
            href="/family/dashboard"
            onClick={(e) => handleNavClick(e, '/family/dashboard', 'FAMILY')}
            className="flex items-center gap-2 p-2 rounded-md text-sm text-slate-700 font-medium hover:bg-slate-50"
          >
            <FamilyPersonaIcon className="w-4 h-4 text-slate-500" />
            Family Portal
          </a>
          <a
            href="/safemap"
            onClick={(e) => handleNavClick(e, '/safemap')}
            className="flex items-center gap-2 p-2 rounded-md text-sm text-slate-700 font-medium hover:bg-slate-50"
          >
            <Map className="w-4 h-4 text-slate-500" />
            SafeMap Navigation
          </a>
          <a
            href="/admin"
            onClick={(e) => handleNavClick(e, '/admin', 'ADMIN')}
            className="flex items-center gap-2 p-2 rounded-md text-sm text-slate-700 font-medium hover:bg-slate-50"
          >
            <AdminPersonaIcon className="w-4 h-4 text-slate-500" />
            Admin &amp; Simulation
          </a>
        </div>
      )}
    </header>
  );
};
