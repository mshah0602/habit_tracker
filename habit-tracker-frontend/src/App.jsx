// INTEGRATION: Added token rehydration/verification on app load per spec:
// - On mount, if token exists in store → call GET /api/auth/me to verify validity
// - If valid → restore user state (updateUser) and proceed to dashboard
// - If invalid/expired (401 or any error) → logout + redirect to /login
// The axios interceptor handles 401→logout automatically, but we also need
// explicit verification here before protected routes are shown.
import { Routes, Route, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';

// Auth
import { useAuthStore } from './store/authStore';
import { getMe } from './api/auth.api';

// Layout
import AppLayout from './components/layout/AppLayout';

// Pages
import LoginPage    from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage    from './pages/DashboardPage';
import HabitsPage       from './pages/HabitsPage';
import HabitDetailPage  from './pages/HabitDetailPage';
import CategoriesPage   from './pages/CategoriesPage';
import RemindersPage    from './pages/RemindersPage';
import SettingsPage     from './pages/SettingsPage';

// Page transition wrapper
const PageWrapper = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -4 }}
    transition={{ duration: 0.2, ease: 'easeOut' }}
  >
    {children}
  </motion.div>
);

// Protected route guard
function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

// Public-only route (redirects authenticated users away from login/register)
function PublicRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}

function App() {
  const { token, isAuthenticated, updateUser, logout } = useAuthStore();
  const [checking, setChecking] = useState(true);

  // On app load: verify stored token is still valid with the backend
  useEffect(() => {
    if (token) {
      getMe()
        .then((user) => {
          updateUser(user); // refresh user data from server
        })
        .catch(() => {
          // Token is invalid/expired — the 401 interceptor will call logout() already,
          // but we also call it here defensively to ensure clean state.
          logout();
        })
        .finally(() => {
          setChecking(false);
        });
    } else {
      setChecking(false);
    }
  }, []); // Run once on mount only

  // Show nothing while we verify the token to avoid flash of protected content
  if (checking) {
    return (
      <div className="min-h-screen bg-eggshell flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-moss border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={
          <PublicRoute><PageWrapper><LoginPage /></PageWrapper></PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute><PageWrapper><RegisterPage /></PageWrapper></PublicRoute>
        } />

        {/* Protected routes — all inside AppLayout */}
        <Route element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }>
          <Route path="/dashboard"   element={<PageWrapper><DashboardPage /></PageWrapper>} />
          <Route path="/habits"      element={<PageWrapper><HabitsPage /></PageWrapper>} />
          <Route path="/habits/:id"  element={<PageWrapper><HabitDetailPage /></PageWrapper>} />
          <Route path="/categories"  element={<PageWrapper><CategoriesPage /></PageWrapper>} />
          <Route path="/reminders"   element={<PageWrapper><RemindersPage /></PageWrapper>} />
          <Route path="/settings"    element={<PageWrapper><SettingsPage /></PageWrapper>} />
        </Route>

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default App;
