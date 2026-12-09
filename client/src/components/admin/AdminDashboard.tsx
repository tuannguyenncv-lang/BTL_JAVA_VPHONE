import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { FileManagerDrawer } from '../common/FileManagerDrawer';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Sản phẩm & Phụ kiện', icon: Package },
  { to: '/admin/suppliers', label: 'Nhà cung cấp', icon: Building2 },
  { to: '/admin/imports', label: 'Phiếu nhập kho', icon: ClipboardList },
  { to: '/admin/brands', label: 'Danh mục hãng', icon: Layers },
  { to: '/admin/hero-video', label: 'Hero & Video', icon: Film },
  { to: '/admin/articles', label: 'Tạp chí Công nghệ', icon: FileText },
  { to: '/admin/orders', label: 'Đơn hàng & Lịch hẹn', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Người dùng', icon: Users },
  { to: '/admin/settings', label: 'Thông tin cửa hàng', icon: Settings },
];

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [fileManagerOpen, setFileManagerOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="h-screen overflow-hidden bg-[#F9F8F6] text-[#1A1A18] flex w-full">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 h-full overflow-y-auto bg-white border-r border-[#E5E2DC] flex-col justify-between z-30">
        <div>
          <div className="h-16 px-6 border-b border-[#E5E2DC] flex items-center justify-between">
            <Link
              to="/"
              className="text-base font-bold tracking-[0.2em] uppercase cursor-pointer whitespace-nowrap"
            >
              <span className="text-[#9E1B1E]">V</span>
              <span>PHONE</span>
            </Link>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Quản trị
            </span>
          </div>

          <nav aria-label="Điều hướng quản trị" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold rounded-sm transition-colors cursor-pointer text-left ${
                      isActive
                        ? 'bg-[#9E1B1E] text-white'
                        : 'text-[#666560] hover:bg-[#F2EFE9] hover:text-[#1A1A18]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#E5E2DC] space-y-2">
          <button
            type="button"
            onClick={() => setFileManagerOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] hover:bg-[#F2EFE9] rounded-sm cursor-pointer transition-colors"
          >
            <FolderOpen className="w-4 h-4 text-[#9E1B1E]" />
            <span>Kho tập tin & Media</span>
          </button>

          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold uppercase tracking-wider border border-[#1A1A18] text-[#1A1A18] hover:bg-[#1A1A18] hover:text-white rounded-sm cursor-pointer transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Xem Storefront</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/45 flex"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-64 bg-white h-full border-r border-[#E5E2DC] flex flex-col justify-between"
          >
            <div>
              <div className="h-16 px-5 border-b border-[#E5E2DC] flex items-center justify-between">
                <span className="text-base font-bold tracking-[0.2em] uppercase">
                  <span className="text-[#9E1B1E]">V</span>PHONE Quản trị
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Đóng thanh bên"
                  className="p-1 text-[#666560]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold rounded-sm cursor-pointer text-left ${
                          isActive
                            ? 'bg-[#9E1B1E] text-white'
                            : 'text-[#666560] hover:bg-[#F2EFE9]'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
            <div className="p-4 border-t border-[#E5E2DC] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  setFileManagerOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] rounded-sm cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 text-[#9E1B1E]" />
                <span>Kho tập tin</span>
              </button>
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold uppercase tracking-wider border border-[#1A1A18] text-[#1A1A18] rounded-sm cursor-pointer"
              >
                <span>Xem Storefront</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="shrink-0 z-30 h-16 bg-white border-b border-[#E5E2DC] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu quản trị"
              className="lg:hidden p-2 border border-[#E5E2DC] rounded-sm cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <span className="text-[#666560] font-medium">Hệ thống quản trị VPhone</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setFileManagerOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold border border-[#E5E2DC] hover:border-[#9E1B1E] hover:text-[#9E1B1E] bg-white text-[#1A1A18] rounded-sm cursor-pointer whitespace-nowrap transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#9E1B1E]" />
              <span className="hidden sm:inline">Quản lý tập tin</span>
              <span className="sm:hidden">Tập tin</span>
            </button>

            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold border border-[#E5E2DC] hover:border-[#1A1A18] bg-white text-[#1A1A18] rounded-sm cursor-pointer whitespace-nowrap transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Xem trang bán</span>
            </Link>

            <div className="hidden md:flex items-center gap-2 border-l border-[#E5E2DC] pl-3 py-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F2EFE9] text-[#1A1A18]">
                <UserCheck className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-medium text-[#1A1A18]">{user?.username || 'Quản trị viên'}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50 rounded-sm cursor-pointer whitespace-nowrap transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        {/* Full-width Main Area with Outlet */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 w-full">
          <Outlet />
        </main>
      </div>

      {/* Global File Manager Drawer */}
      <FileManagerDrawer
        isOpen={fileManagerOpen}
        onClose={() => setFileManagerOpen(false)}
      />
    </div>
  );
}
