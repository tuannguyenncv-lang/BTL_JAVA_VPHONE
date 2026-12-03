import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const AdminRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, checked, isLoading } = useAuth();
  const location = useLocation();

  if (!checked || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d0f12]">
        <div className="flex flex-col items-center gap-3 text-xs text-neutral-400">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-700 border-t-amber-500" />
          <span>Đang xác thực phiên quản trị...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

