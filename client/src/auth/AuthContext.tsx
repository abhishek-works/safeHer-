import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserProfile, PoliceOfficer } from '../types/index';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  role: 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN' | null;
  profile: UserProfile | null;
  officer: PoliceOfficer | null;
  token: string | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  fastDemoLogin: (role: 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN') => Promise<void>;
  switchPersona: (role: 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN') => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [officer, setOfficer] = useState<PoliceOfficer | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('safeher_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    try {
      if (!localStorage.getItem('safeher_token')) {
        setUser(null);
        setLoading(false);
        return;
      }
      const res = await api.getMe();
      if (res.success && res.data) {
        setUser(res.data.user);
        setProfile(res.data.profile || null);
        setOfficer(res.data.officer || null);
      }
    } catch (err) {
      console.error('Session verification failed:', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login({ email, password: pass });
    if (res.success && res.data) {
      localStorage.setItem('safeher_token', res.data.accessToken);
      localStorage.setItem('safeher_refresh', res.data.refreshToken);
      setToken(res.data.accessToken);
      setUser(res.data.user);
      setProfile(res.data.profile || null);
      setOfficer(res.data.officer || null);
    }
  };

  const fastDemoLogin = async (role: 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN') => {
    const credentials = {
      WOMAN: { email: 'aditi@safeher.local', pass: 'AditiSafe2026!' },
      POLICE: { email: 'inspector.sharma@police.gov.in', pass: 'PoliceDuty2026!' },
      FAMILY: { email: 'rajesh.father@family.local', pass: 'FamilySafe2026!' },
      ADMIN: { email: 'admin@safeher.local', pass: 'AdminSecret2026!' }
    }[role];

    setLoading(true);
    try {
      await login(credentials.email, credentials.pass);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('safeher_token');
    localStorage.removeItem('safeher_refresh');
    setToken(null);
    setUser(null);
    setProfile(null);
    setOfficer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        profile,
        officer,
        token,
        loading,
        login,
        fastDemoLogin,
        switchPersona: fastDemoLogin,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
