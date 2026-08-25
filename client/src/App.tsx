import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { SocketProvider } from './socket/socketContext';
import { Navbar } from './components/Navbar';
import { WomanDashboard } from './pages/WomanDashboard';
import { PoliceDashboard } from './pages/PoliceDashboard';
import { FamilyDashboard } from './pages/FamilyDashboard';
import { SafeMapPage } from './pages/SafeMapPage';
import { AdminPage } from './pages/AdminPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { user, loading, fastDemoLogin } = useAuth();
  const [autoSwitching, setAutoSwitching] = React.useState(false);

  React.useEffect(() => {
    // If user is logged in as a demo user and visits a route requiring another persona, auto-upgrade persona seamlessly
    if (!loading && user && allowedRoles && !allowedRoles.includes(user.role)) {
      const targetRole = allowedRoles[0] as 'WOMAN' | 'POLICE' | 'FAMILY' | 'ADMIN';
      if (targetRole) {
        setAutoSwitching(true);
        fastDemoLogin(targetRole).finally(() => setAutoSwitching(false));
      }
    }
  }, [loading, user?.role, allowedRoles]);

  if (loading || autoSwitching) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-slate-500 gap-2">
        <div className="w-7 h-7 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-semibold text-slate-600">Verifying security session...</span>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col justify-between font-sans">
            <div>
              <Navbar />
              <main>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signin" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/signup" element={<RegisterPage />} />
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <WomanDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/police/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['POLICE', 'ADMIN']}>
                        <PoliceDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/family/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['FAMILY', 'ADMIN', 'WOMAN']}>
                        <FamilyDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/safemap"
                    element={
                      <ProtectedRoute>
                        <SafeMapPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['ADMIN']}>
                        <AdminPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>

            <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                <span>SafeHer &copy; 2026 — Public Safety &amp; CAD Emergency Dispatch Platform.</span>
                <span className="text-[11px] text-slate-400">Authorized for Emergency Response &amp; Victim Safety Surveillance.</span>
              </div>
            </footer>
          </div>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
};
