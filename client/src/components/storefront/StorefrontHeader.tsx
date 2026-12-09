import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LogIn,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useSmoothScroll } from '../SmoothScrollProvider';
import type { ProductCategory, StorefrontNavItem } from '../../types/cms';
import { normalizeStoreInfo } from '../../utils/storefrontDefaults';
import { SmartImage } from '../SmartImage';

export function StorefrontHeader() {
  const routerNavigate = useNavigate();
  const location = useLocation();
  const {
    cmsState,
    cartTotals,
    activeCategory,
    setActiveCategory,
    setIsCartOpen,
    setIsSearchOpen,
  } = useStore();
  const { customer, openAuthModal, openAccountModal, logout } = useCustomerAuth();
  const { scrollToTarget } = useSmoothScroll();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);

  const info = normalizeStoreInfo(cmsState.storeInfo);
  const { headerConfig } = info;
  const visibleNavItems = headerConfig.navItems.filter((item) => item.isVisible);

  const ensureHomeThen = (fn: () => void) => {
    if (location.pathname !== '/') {
      routerNavigate('/');
      setTimeout(fn, 80);
    } else {
      fn();
    }
  };

  const handleNavClick = (item: StorefrontNavItem) => {
    setMobileMenuOpen(false);
    if (item.targetType === 'top') {
      setActiveCategory('all');
      ensureHomeThen(() => scrollToTarget(0));
    } else if (item.targetType === 'category') {
      const cat = (item.targetValue || 'all') as ProductCategory | 'all';
      setActiveCategory(cat);
      ensureHomeThen(() => scrollToTarget('#catalog'));
    } else if (item.targetType === 'section') {
      const selector = item.targetValue.startsWith('#')
        ? item.targetValue
        : `#${item.targetValue}`;
      ensureHomeThen(() => scrollToTarget(selector));
    } else if (item.targetType === 'url') {
      if (/^https?:\/\//i.test(item.targetValue)) {
        window.open(item.targetValue, '_blank', 'noopener,noreferrer');
      } else {
        routerNavigate(item.targetValue || '/');
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#F9F8F6]/90 backdrop-blur-md border-b border-[#E5E2DC]">
      <div className="max-w-[1320px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark / Logo */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory('all');
            ensureHomeThen(() => scrollToTarget(0));
          }}
          className="inline-flex items-center gap-2 text-xl font-bold tracking-[0.22em] uppercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9E1B1E]"
          aria-label={`${info.brandName} Trang chủ`}
        >
          {headerConfig.logoImage ? (
            <SmartImage
              src={headerConfig.logoImage}
              alt={info.brandName}
              className="h-8 w-auto object-contain"
            />
          ) : (
            <span>
              <span className="text-[#9E1B1E]">{headerConfig.logoAccent}</span>
              <span className="text-[#1A1A18]">{headerConfig.logoRest}</span>
            </span>
          )}
        </button>

        {/* Zone 2: Dynamic navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#666560]"
        >
          {visibleNavItems.map((item) => {
            const isActive =
              (item.targetType === 'url' && location.pathname.startsWith(item.targetValue)) ||
              (item.targetType === 'category' &&
                location.pathname === '/' &&
                activeCategory === item.targetValue);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b cursor-pointer ${
                  isActive
                    ? 'text-[#9E1B1E] font-semibold border-[#9E1B1E]'
                    : 'border-transparent hover:text-[#1A1A18] hover:border-[#9E1B1E]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {headerConfig.showAdminLink && (
            <button
              type="button"
              onClick={() => routerNavigate('/admin')}
              className="text-xs font-semibold uppercase tracking-wider text-[#9E1B1E] hover:underline cursor-pointer ml-2"
            >
              {headerConfig.adminLinkLabel}
            </button>
          )}
        </nav>

        {/* Zone 3: Search, User Account & Cart Utility Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Tìm kiếm sản phẩm"
            className="inline-flex items-center justify-center w-10 h-10 text-[#1A1A18] hover:text-[#9E1B1E] transition-colors rounded-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9E1B1E]"
          >
            <Search className="w-[18px] h-[18px] stroke-[1.75]" />
          </button>

          {/* Customer Account Icon & Dropdown */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-label={customer ? `Tài khoản ${customer.fullName}` : 'Tài khoản khách hàng'}
              aria-expanded={userMenuOpen}
              className={`inline-flex items-center justify-center gap-1.5 h-10 px-2.5 border rounded-sm cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#9E1B1E] ${
                customer
                  ? 'border-[#9E1B1E]/40 bg-[#9E1B1E]/5 text-[#9E1B1E]'
                  : 'border-[#E5E2DC] bg-white text-[#1A1A18] hover:border-[#9E1B1E] hover:text-[#9E1B1E]'
              }`}
            >
              {customer ? (
                <>
                  <UserCheck className="w-[17px] h-[17px] stroke-[1.9]" />
                  <span className="hidden md:inline text-xs font-semibold max-w-[110px] truncate">
                    {customer.fullName.split(' ').slice(-1)[0]}
                  </span>
                </>
              ) : (
                <User className="w-[18px] h-[18px] stroke-[1.75]" />
              )}
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E5E2DC] rounded-sm shadow-xl py-1.5 z-50">
                {customer ? (
                  <>
                    <div className="px-4 py-2.5 border-b border-[#E5E2DC] bg-[#F9F8F6]">
                      <p className="text-xs font-bold text-[#1A1A18] truncate">
                        {customer.fullName}
                      </p>
                      <p className="text-[11px] text-[#666560] tabular-nums">
                        {customer.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        openAccountModal('orders');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#1A1A18] hover:bg-[#F9F8F6] hover:text-[#9E1B1E] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Package className="w-4 h-4 shrink-0" />
                      <span>Quản lý đơn hàng của tôi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        openAccountModal('profile');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-medium text-[#1A1A18] hover:bg-[#F9F8F6] hover:text-[#9E1B1E] flex items-center gap-2.5 cursor-pointer"
                    >
                      <User className="w-4 h-4 shrink-0" />
                      <span>Thông tin cá nhân</span>
                    </button>
                    <div className="my-1 border-t border-[#E5E2DC]" />
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#9E1B1E] hover:bg-[#9E1B1E]/5 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Đăng xuất</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="px-4 py-2 border-b border-[#E5E2DC] bg-[#F9F8F6]">
                      <p className="text-[11px] text-[#666560]">
                        Đăng nhập để lưu thông tin &amp; theo dõi đơn hàng
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        routerNavigate('/admin/login');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#1A1A18] hover:bg-[#F9F8F6] hover:text-[#9E1B1E] flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 shrink-0" />
                      <span>Đăng nhập</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        routerNavigate('/admin/login?mode=register');
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#1A1A18] hover:bg-[#F9F8F6] hover:text-[#9E1B1E] flex items-center gap-2.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>Đăng ký tài khoản</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Mở giỏ hàng (${cartTotals.itemCount} sản phẩm)`}
            className="relative inline-flex items-center justify-center gap-2 h-10 px-3 border border-[#E5E2DC] bg-white hover:border-[#9E1B1E] text-[#1A1A18] transition-colors rounded-sm cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#9E1B1E]"
          >
            <ShoppingBag className="w-[17px] h-[17px] stroke-[1.75]" />
            <span className="hidden sm:inline text-xs font-semibold tracking-wide uppercase">
              {headerConfig.cartButtonLabel}
            </span>
            <span
              data-testid="cart-badge-count"
              className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold tabular-nums text-white bg-[#9E1B1E] rounded-sm"
            >
              {cartTotals.itemCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 border border-[#E5E2DC] text-[#1A1A18] rounded-sm cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#F9F8F6] border-b border-[#E5E2DC] px-4 py-5 space-y-1">
          {visibleNavItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item)}
              className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
            >
              {item.label}
            </button>
          ))}

          {customer ? (
            <div className="pt-2 space-y-1 border-t border-[#E5E2DC]">
              <p className="py-1 text-xs font-bold text-[#9E1B1E]">
                {customer.fullName} ({customer.phone})
              </p>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAccountModal('orders');
                }}
                className="block w-full text-left py-2 text-xs font-medium text-[#1A1A18]"
              >
                Quản lý đơn hàng của tôi
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAccountModal('profile');
                }}
                className="block w-full text-left py-2 text-xs font-medium text-[#1A1A18]"
              >
                Thông tin cá nhân
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="block w-full text-left py-2 text-xs font-semibold text-[#9E1B1E]"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="pt-2 flex gap-2 border-t border-[#E5E2DC]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  routerNavigate('/admin/login');
                }}
                className="flex-1 py-2 text-xs font-semibold bg-[#9E1B1E] text-white rounded-sm"
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  routerNavigate('/admin/login?mode=register');
                }}
                className="flex-1 py-2 text-xs font-semibold border border-[#1A1A18] text-[#1A1A18] rounded-sm"
              >
                Đăng ký
              </button>
            </div>
          )}

          {headerConfig.showAdminLink && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                routerNavigate('/admin');
              }}
              className="block w-full text-left pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-[#9E1B1E]"
            >
              {headerConfig.adminLinkLabel}
            </button>
          )}
        </div>
      )}
    </header>
  );
}
