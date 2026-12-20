import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/auth/authService';
import { userService } from '../services/users/userService';
import { setAuthTokenProvider } from '../services/api/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authService.getCurrentSession());
  const [profile, setProfile] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAuthTokenProvider(() => session?.token || null);
  }, [session]);

  const loadUserData = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setPreferences(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await userService.getProfileAndPreferences(userId);
      setProfile(data.profile);
      setPreferences(data.preferences);
    } catch {
      setProfile(null);
      setPreferences(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user_id) {
      loadUserData(session.user_id);
    } else {
      setLoading(false);
    }
  }, [session?.user_id, loadUserData]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    setSession(res.session);
    const data = await userService.getProfileAndPreferences(res.session.user_id);
    setProfile(data.profile);
    setPreferences(data.preferences);
    return res;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    setSession(res.session);
    const data = await userService.getProfileAndPreferences(res.session.user_id);
    setProfile(data.profile);
    setPreferences(data.preferences);
    return res;
  };

  const logout = async () => {
    await authService.logout();
    setSession(null);
    setProfile(null);
    setPreferences(null);
  };

  const updateProfile = async (updates) => {
    if (!session?.user_id) throw new Error('Not authenticated.');
    const next = await userService.updateProfile(session.user_id, updates);
    setProfile(next);
    return next;
  };

  const updatePreferences = async (updates) => {
    if (!session?.user_id) throw new Error('Not authenticated.');
    const next = await userService.updatePreferences(session.user_id, updates);
    setPreferences(next);
    return next;
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        preferences,
        isAuthenticated: Boolean(session?.user_id),
        loading,
        login,
        register,
        logout,
        updateProfile,
        updatePreferences,
        refreshUser: () => loadUserData(session?.user_id),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
