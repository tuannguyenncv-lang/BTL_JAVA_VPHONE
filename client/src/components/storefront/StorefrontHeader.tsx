import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useSmoothScroll } from '../SmoothScrollProvider';
import type { ProductCategory } from '../../types/cms';

export function StorefrontHeader() {
  const routerNavigate = useNavigate();
  const {
    cartTotals,
    setActiveCategory,
    setIsCartOpen,
    setIsSearchOpen,
  } = useStore();
  const { scrollToTarget } = useSmoothScroll();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavCategory = (category: ProductCategory | 'all') => {
    setActiveCategory(category);
    setMobileMenuOpen(false);
    scrollToTarget('#catalog');
  };

  const handleNavSection = (selector: string) => {
    setMobileMenuOpen(false);
    scrollToTarget(selector);
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-[#F9F8F6]/90 backdrop-blur-md border-b border-[#E5E2DC]">
      <div className="max-w-[1320px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory('all');
            scrollToTarget(0);
          }}
          className="text-xl font-bold tracking-[0.22em] uppercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9E1B1E]"
          aria-label="VPhone Trang chủ"
        >
          <span className="text-[#9E1B1E]">V</span>
          <span className="text-[#1A1A18]">PHONE</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-[#666560]"
        >
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              scrollToTarget(0);
            }}
            className="hover:text-[#1A1A18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9E1B1E] cursor-pointer"
          >
            Trang chủ
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('iphone')}
            className="hover:text-[#1A1A18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9E1B1E] cursor-pointer"
          >
            iPhone
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('samsung')}
            className="hover:text-[#1A1A18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9E1B1E] cursor-pointer"
          >
            Samsung
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('android')}
            className="hover:text-[#1A1A18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9E1B1E] cursor-pointer"
          >
            Xiaomi & Flagship
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('accessories')}
            className="hover:text-[#1A1A18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9E1B1E] cursor-pointer"
          >
            Phụ kiện
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('#journal')}
            className="hover:text-[#1A1A18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9E1B1E] cursor-pointer"
          >
            Tạp chí Công nghệ
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('#showroom')}
            className="hover:text-[#1A1A18] transition-colors whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#9E1B1E] cursor-pointer"
          >
            Showroom
          </button>
          <button
            type="button"
            onClick={() => routerNavigate('/admin')}
            className="text-xs font-semibold uppercase tracking-wider text-[#9E1B1E] hover:underline cursor-pointer ml-2"
          >
            Quản trị
          </button>
        </nav>

        {/* Zone 3: Search & Cart Utility Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Tìm kiếm sản phẩm"
            className="inline-flex items-center justify-center w-10 h-10 text-[#1A1A18] hover:text-[#9E1B1E] transition-colors rounded-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9E1B1E]"
          >
            <Search className="w-[18px] h-[18px] stroke-[1.75]" />
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Mở giỏ hàng (${cartTotals.itemCount} sản phẩm)`}
            className="relative inline-flex items-center justify-center gap-2 h-10 px-3 border border-[#E5E2DC] bg-white hover:border-[#9E1B1E] text-[#1A1A18] transition-colors rounded-sm cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#9E1B1E]"
          >
            <ShoppingBag className="w-[17px] h-[17px] stroke-[1.75]" />
            <span className="hidden sm:inline text-xs font-semibold tracking-wide uppercase">
              Giỏ hàng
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
          <button
            type="button"
            onClick={() => {
              setActiveCategory('all');
              setMobileMenuOpen(false);
              scrollToTarget(0);
            }}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
          >
            Trang chủ
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('iphone')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
          >
            iPhone
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('samsung')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
          >
            Samsung
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('android')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
          >
            Xiaomi & Flagship
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('accessories')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
          >
            Phụ kiện
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('#journal')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
          >
            Tạp chí Công nghệ
          </button>
          <button
            type="button"
            onClick={() => handleNavSection('#showroom')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1A18] border-b border-[#E5E2DC]/60"
          >
            Showroom
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              routerNavigate('/admin');
            }}
            className="block w-full text-left pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-[#9E1B1E]"
          >
            Quản trị hệ thống (/admin)
          </button>
        </div>
      )}
    </header>
  );
}
