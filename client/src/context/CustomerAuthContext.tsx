import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CustomerProfile } from '../types/cms';
import {
  apiCustomerLogin,
  apiCustomerLogout,
  apiCustomerMe,
  apiCustomerRegister,
  apiCustomerUpdateProfile,
} from '../api';

interface CustomerAuthContextValue {
  customer: CustomerProfile | null;
  checked: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authTab: 'login' | 'register';
  isAccountModalOpen: boolean;
  accountTab: 'orders' | 'profile';
  openAuthModal: (tab?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  setAuthTab: (tab: 'login' | 'register') => void;
  openAccountModal: (tab?: 'orders' | 'profile') => void;
  closeAccountModal: () => void;
  setAccountTab: (tab: 'orders' | 'profile') => void;
  refreshCustomer: () => Promise<CustomerProfile | null>;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (payload: {
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
    password: string;
  }) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (payload: {
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const CustomerAuthContext = createContext<CustomerAuthContextValue | null>(null);

export const CustomerAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [checked, setChecked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<'orders' | 'profile'>('orders');

  const refreshCustomer = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiCustomerMe();
      if (res.success && res.data) {
        setCustomer(res.data);
        setChecked(true);
        return res.data;
      }
      setCustomer(null);
      setChecked(true);
      return null;
    } catch {
      setCustomer(null);
      setChecked(true);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCustomer();
  }, [refreshCustomer]);

  const openAuthModal = useCallback((tab: 'login' | 'register' = 'login') => {
    setAuthTab(tab);
    setIsAccountModalOpen(false);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);

  const openAccountModal = useCallback((tab: 'orders' | 'profile' = 'orders') => {
    setAccountTab(tab);
    setIsAuthModalOpen(false);
    setIsAccountModalOpen(true);
  }, []);

  const closeAccountModal = useCallback(() => setIsAccountModalOpen(false), []);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await apiCustomerLogin(identifier, password);
    if (res.success && res.data) {
      setCustomer(res.data);
      setChecked(true);
      setIsAuthModalOpen(false);
      return { success: true };
    }
    return { success: false, error: res.error || 'Đăng nhập không thành công.' };
  }, []);

  const register = useCallback(
    async (payload: {
      fullName: string;
      phone: string;
      email?: string;
      address?: string;
      password: string;
    }) => {
      const res = await apiCustomerRegister(payload);
      if (res.success && res.data) {
        setCustomer(res.data);
        setChecked(true);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, error: res.error || 'Đăng ký không thành công.' };
    },
    [],
  );

  const updateProfile = useCallback(
    async (payload: { fullName: string; phone: string; email?: string; address?: string }) => {
      const res = await apiCustomerUpdateProfile(payload);
      if (res.success && res.data) {
        setCustomer(res.data);
        return { success: true };
      }
      return { success: false, error: res.error || 'Cập nhật thông tin không thành công.' };
    },
    [],
  );

  const logout = useCallback(async () => {
    await apiCustomerLogout();
    setCustomer(null);
    setIsAccountModalOpen(false);
  }, []);

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        checked,
        isLoading,
        isAuthModalOpen,
        authTab,
        isAccountModalOpen,
        accountTab,
        openAuthModal,
        closeAuthModal,
        setAuthTab,
        openAccountModal,
        closeAccountModal,
        setAccountTab,
        refreshCustomer,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
};

export function useCustomerAuth(): CustomerAuthContextValue {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error('useCustomerAuth must be used inside CustomerAuthProvider');
  return ctx;
}

