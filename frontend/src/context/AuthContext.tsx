import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { AdminUser } from '../types/cms';
import { apiGetMe, apiLogout } from '../services/api';

interface AuthContextValue {
  user: AdminUser | null;
  checked: boolean;
  isLoading: boolean;
  setUser: (user: AdminUser | null) => void;
  verifySession: () => Promise<AdminUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<AdminUser | null>(null);
  const [checked, setChecked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const setUser = useCallback((u: AdminUser | null) => {
    setUserState(u);
    setChecked(true);
  }, []);

  const verifySession = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetMe();
      if (res.success && res.user) {
        setUserState(res.user);
        setChecked(true);
        return res.user;
      } else {
        setUserState(null);
        setChecked(true);
        return null;
      }
    } catch {
      setUserState(null);
      setChecked(true);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    setUserState(null);
    setChecked(true);
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  return (
    <AuthContext.Provider value={{ user, checked, isLoading, setUser, verifySession, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

