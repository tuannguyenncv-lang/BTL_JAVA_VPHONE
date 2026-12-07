import React, { useEffect, useState, useCallback } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  ExternalLink,
  FileText,
  Globe,
  Landmark,
  LayoutTemplate,
  Menu as MenuIcon,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiGetSettings, apiSaveSettings } from '../../api';
import { useStore } from '../../context/StoreContext';
import { MediaPickerField } from '../common/MediaPickerField';
import { PaymentSettingsTab } from './PaymentSettingsTab';
import type {
  NavTargetType,
  PolicyItem,
  ShowroomLocation,
  StorefrontNavItem,
} from '../../types/cms';
import {
  DEFAULT_NAV_ITEMS,
  DEFAULT_POLICIES,
  NormalizedStoreInfo,
  normalizeStoreInfo,
} from '../../utils/storefrontDefaults';

type SettingsTab = 'brand' | 'header' | 'sections' | 'showrooms' | 'footer' | 'payment';

export function AdminSettings() {
  const { refreshStorefront, updateStoreInfo } = useStore();
  const [activeTab, setActiveTab] = useState<SettingsTab>('brand');
  const [draft, setDraft] = useState<NormalizedStoreInfo>(() =>
    normalizeStoreInfo(null)
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetSettings();
      if (res.success && res.data && Object.keys(res.data).length > 0) {
        setDraft(normalizeStoreInfo(res.data));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await apiSaveSettings(draft);
      if (res.success) {
        updateStoreInfo(draft);
        await refreshStorefront();
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setIsSaving(false);
    }
  };

  /* --- Showroom helpers --- */
  const updateShowroom = (
    idx: number,
    field: keyof ShowroomLocation,
    val: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      showrooms: prev.showrooms.map((room, i) =>
        i === idx ? { ...room, [field]: val } : room
      ),
    }));
  };

  const addShowroom = () => {
    setDraft((prev) => ({
      ...prev,
      showrooms: [
        ...prev.showrooms,
        { name: 'VPhone Showroom Mới', address: '', phone: prev.hotline },
      ],
    }));
  };

  const removeShowroom = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      showrooms: prev.showrooms.filter((_, i) => i !== idx),
    }));
  };

  /* --- Header Nav helpers --- */
  const updateNavItem = (
    idx: number,
    patch: Partial<StorefrontNavItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      headerConfig: {
        ...prev.headerConfig,
        navItems: prev.headerConfig.navItems.map((item, i) =>
          i === idx ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const moveNavItem = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const list = [...prev.headerConfig.navItems];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return {
        ...prev,
        headerConfig: { ...prev.headerConfig, navItems: list },
      };
    });
  };

  const addNavItem = () => {
    setDraft((prev) => ({
      ...prev,
      headerConfig: {
        ...prev.headerConfig,
        navItems: [
          ...prev.headerConfig.navItems,
          {
            id: `nav-${Date.now()}`,
            label: 'Mục menu mới',
            targetType: 'section',
            targetValue: '#catalog',
            isVisible: true,
          },
        ],
      },
    }));
  };

  const removeNavItem = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      headerConfig: {
        ...prev.headerConfig,
        navItems: prev.headerConfig.navItems.filter((_, i) => i !== idx),
      },
    }));
  };

  const resetDefaultNav = () => {
    setDraft((prev) => ({
      ...prev,
      headerConfig: {
        ...prev.headerConfig,
        navItems: DEFAULT_NAV_ITEMS.map((i) => ({ ...i })),
      },
    }));
  };

  /* --- Policy helpers --- */
  const updatePolicy = (idx: number, patch: Partial<PolicyItem>) => {
    setDraft((prev) => ({
      ...prev,
      policies: prev.policies.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  };

  const addPolicy = () => {
    setDraft((prev) => ({
      ...prev,
      policies: [
        ...prev.policies,
        {
          id: `pol-${Date.now()}`,
          title: 'Chính sách đặc quyền mới',
          summary: 'Tóm tắt ngắn gọn quyền lợi dành cho khách hàng.',
          details: ['Nội dung chi tiết điều khoản 1.'],
        },
      ],
    }));
  };

  const removePolicy = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      policies: prev.policies.filter((_, i) => i !== idx),
    }));
  };

  const movePolicy = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const list = [...prev.policies];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, policies: list };
    });
  };

  const updatePolicyDetail = (pIdx: number, dIdx: number, val: string) => {
    setDraft((prev) => ({
      ...prev,
      policies: prev.policies.map((p, i) =>
        i === pIdx
          ? {
              ...p,
              details: p.details.map((d, j) => (j === dIdx ? val : d)),
            }
          : p
      ),
    }));
  };

  const addPolicyDetail = (pIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      policies: prev.policies.map((p, i) =>
        i === pIdx
          ? { ...p, details: [...p.details, 'Nội dung chi tiết mới...'] }
          : p
      ),
    }));
  };

  const removePolicyDetail = (pIdx: number, dIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      policies: prev.policies.map((p, i) =>
        i === pIdx
          ? { ...p, details: p.details.filter((_, j) => j !== dIdx) }
          : p
      ),
    }));
  };

  const tabs: { key: SettingsTab; label: string; icon: React.ElementType }[] = [
    { key: 'brand', label: 'Thương hiệu & Liên hệ', icon: Globe },
    { key: 'header', label: 'Menu & Header', icon: MenuIcon },
    { key: 'sections', label: 'Tiêu đề Khối Trang chủ', icon: LayoutTemplate },
    { key: 'showrooms', label: `Showroom (${draft.showrooms.length})`, icon: Building2 },
    { key: 'footer', label: `Footer & Chính sách (${draft.policies.length})`, icon: ShieldCheck },
    { key: 'payment', label: 'Thanh toán Online (ACB)', icon: Landmark },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6 w-full">
      {/* Page Title & Quick Save Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E1B1E]">
            Cấu hình Giao diện & Hệ thống
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1A1A18] tracking-tight mt-0.5">
            Thông tin Cửa hàng & Trang chủ
          </h1>
          <p className="text-xs sm:text-sm text-[#666560] mt-0.5">
            Quản lý toàn bộ thương hiệu, thanh điều hướng, tiêu đề các mục, showroom, footer và chính sách
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-semibold border border-[#E5E2DC] bg-white hover:border-[#1A1A18] text-[#1A1A18] rounded-sm cursor-pointer transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Xem Trang chủ</span>
          </Link>
          {activeTab !== 'payment' && (
            <button
              type="submit"
              disabled={isSaving || isLoading}
              className="inline-flex items-center gap-2 h-10 px-5 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Đang lưu...' : 'Lưu toàn bộ cài đặt'}</span>
            </button>
          )}
        </div>
      </div>

      {saved && (
        <div className="bg-[#1A1A18] text-white px-4 py-3 text-xs font-semibold rounded-sm flex items-center gap-2">
          <Check className="w-4 h-4 text-[#9E1B1E]" />
          <span>Đã lưu và đồng bộ toàn bộ cấu hình lên Trang chủ thành công!</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E5E2DC] pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-sm border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                  : 'bg-white text-[#666560] border-[#E5E2DC] hover:text-[#1A1A18] hover:border-[#1A1A18]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          TAB 1: BRAND, CONTACT & FLOATING WIDGET
         ===================================================================== */}
      {activeTab === 'brand' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Nhận diện Thương hiệu & Thông tin Liên hệ
              </h2>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Tên thương hiệu đầy đủ
                  </label>
                  <input
                    type="text"
                    value={draft.brandName}
                    onChange={(e) =>
                      setDraft({ ...draft, brandName: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Chữ Logo nhấn đỏ
                  </label>
                  <input
                    type="text"
                    value={draft.headerConfig.logoAccent}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        headerConfig: {
                          ...draft.headerConfig,
                          logoAccent: e.target.value,
                        },
                      })
                    }
                    placeholder="VD: V"
                    className="w-full h-10 px-3 text-sm font-bold text-[#9E1B1E] border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Phần chữ Logo còn lại
                  </label>
                  <input
                    type="text"
                    value={draft.headerConfig.logoRest}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        headerConfig: {
                          ...draft.headerConfig,
                          logoRest: e.target.value,
                        },
                      })
                    }
                    placeholder="VD: PHONE"
                    className="w-full h-10 px-3 text-sm font-bold border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
              </div>

              <MediaPickerField
                label="Ảnh Logo tùy chọn (Để trống nếu muốn dùng Logo chữ ở trên)"
                value={draft.headerConfig.logoImage || ''}
                onChange={(url) =>
                  setDraft({
                    ...draft,
                    headerConfig: { ...draft.headerConfig, logoImage: url },
                  })
                }
                placeholder="Chọn ảnh logo PNG/SVG hoặc để trống dùng chữ VPHONE..."
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Giờ mở cửa
                  </label>
                  <input
                    type="text"
                    value={draft.hours}
                    onChange={(e) =>
                      setDraft({ ...draft, hours: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Email chăm sóc khách hàng
                  </label>
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) =>
                      setDraft({ ...draft, email: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Hotline hỗ trợ
                  </label>
                  <input
                    type="text"
                    value={draft.hotline}
                    onChange={(e) =>
                      setDraft({ ...draft, hotline: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Tên / Số Zalo hiển thị
                  </label>
                  <input
                    type="text"
                    value={draft.zaloLabel}
                    onChange={(e) =>
                      setDraft({ ...draft, zaloLabel: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Link Zalo trực tiếp (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={draft.floatingConfig.zaloUrl}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        floatingConfig: {
                          ...draft.floatingConfig,
                          zaloUrl: e.target.value,
                        },
                      })
                    }
                    placeholder="VD: https://zalo.me/0988888999"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Triết lý thương hiệu & Giới thiệu ngắn (Hiển thị ở cột trái Footer)
                </label>
                <textarea
                  rows={3}
                  value={draft.philosophy}
                  onChange={(e) =>
                    setDraft({ ...draft, philosophy: e.target.value })
                  }
                  className="w-full p-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
            </div>
          </div>

          {/* Floating Contact Widget Config */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Nút Liên hệ nhanh Nổi góc phải màn hình
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.floatingConfig.isVisible}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      floatingConfig: {
                        ...draft.floatingConfig,
                        isVisible: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#9E1B1E]"
                />
                <span>Hiển thị trên Trang chủ</span>
              </label>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Nhãn nút thu gọn
                </label>
                <input
                  type="text"
                  value={draft.floatingConfig.buttonLabel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      floatingConfig: {
                        ...draft.floatingConfig,
                        buttonLabel: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Tiêu đề hộp thoại
                </label>
                <input
                  type="text"
                  value={draft.floatingConfig.dialogTitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      floatingConfig: {
                        ...draft.floatingConfig,
                        dialogTitle: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Mô tả dưới số Hotline
                </label>
                <input
                  type="text"
                  value={draft.floatingConfig.hotlineSubtext}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      floatingConfig: {
                        ...draft.floatingConfig,
                        hotlineSubtext: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Nhãn nút Đặt lịch
                </label>
                <input
                  type="text"
                  value={draft.floatingConfig.bookingButtonText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      floatingConfig: {
                        ...draft.floatingConfig,
                        bookingButtonText: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: HEADER & NAVIGATION MENU
         ===================================================================== */}
      {activeTab === 'header' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Nút chức năng trên Thanh Header
              </h2>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Nhãn nút Giỏ hàng
                </label>
                <input
                  type="text"
                  value={draft.headerConfig.cartButtonLabel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      headerConfig: {
                        ...draft.headerConfig,
                        cartButtonLabel: e.target.value,
                      },
                    })
                  }
                  className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Nhãn liên kết Quản trị
                </label>
                <input
                  type="text"
                  value={draft.headerConfig.adminLinkLabel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      headerConfig: {
                        ...draft.headerConfig,
                        adminLinkLabel: e.target.value,
                      },
                    })
                  }
                  className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
              <label className="inline-flex items-center gap-2 h-10 px-3 border border-[#E5E2DC] bg-[#F9F8F6] rounded-sm text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.headerConfig.showAdminLink}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      headerConfig: {
                        ...draft.headerConfig,
                        showAdminLink: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#9E1B1E]"
                />
                <span>Hiển thị nút &ldquo;{draft.headerConfig.adminLinkLabel}&rdquo; trên Header</span>
              </label>
            </div>
          </div>

          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                  Danh sách Mục Menu trên Header ({draft.headerConfig.navItems.length})
                </h2>
                <p className="text-[11px] text-[#666560] mt-0.5">
                  Tùy chỉnh tên gọi, thứ tự hiển thị hoặc thêm liên kết mới trên thanh điều hướng
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetDefaultNav}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E5E2DC] bg-white hover:border-[#1A1A18] text-[#666560] hover:text-[#1A1A18] rounded-sm cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Mặc định</span>
                </button>
                <button
                  type="button"
                  onClick={addNavItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#9E1B1E] text-white rounded-sm cursor-pointer hover:bg-[#7A1215]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm mục Menu</span>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-3">
              {draft.headerConfig.navItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3.5 border border-[#E5E2DC] bg-[#F9F8F6] rounded-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                      Tên hiển thị
                    </label>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        updateNavItem(idx, { label: e.target.value })
                      }
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                      Hành động khi bấm
                    </label>
                    <select
                      value={item.targetType}
                      onChange={(e) => {
                        const nextType = e.target.value as NavTargetType;
                        const defaultVal =
                          nextType === 'top'
                            ? '0'
                            : nextType === 'category'
                            ? 'iphone'
                            : nextType === 'section'
                            ? '#journal'
                            : '/';
                        updateNavItem(idx, {
                          targetType: nextType,
                          targetValue: defaultVal,
                        });
                      }}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    >
                      <option value="top">Cuộn lên đầu Trang chủ</option>
                      <option value="category">Lọc theo Danh mục SP</option>
                      <option value="section">Cuộn tới Khu vực (#id)</option>
                      <option value="url">Mở đường dẫn (URL)</option>
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                      Đích đến
                    </label>
                    {item.targetType === 'top' ? (
                      <input
                        type="text"
                        disabled
                        value="Đầu trang (0)"
                        className="w-full h-9 px-2.5 text-xs bg-slate-100 text-[#666560] border border-[#E5E2DC] rounded-sm"
                      />
                    ) : item.targetType === 'category' ? (
                      <select
                        value={item.targetValue}
                        onChange={(e) =>
                          updateNavItem(idx, { targetValue: e.target.value })
                        }
                        className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                      >
                        <option value="all">Tất cả sản phẩm</option>
                        <option value="iphone">iPhone</option>
                        <option value="samsung">Samsung</option>
                        <option value="android">Android Flagship</option>
                        <option value="accessories">Phụ kiện</option>
                      </select>
                    ) : item.targetType === 'section' ? (
                      <select
                        value={item.targetValue}
                        onChange={(e) =>
                          updateNavItem(idx, { targetValue: e.target.value })
                        }
                        className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                      >
                        <option value="#brands">Khu vực Thương hiệu (#brands)</option>
                        <option value="#catalog">Bộ sưu tập SP (#catalog)</option>
                        <option value="#journal">Tạp chí Công nghệ (#journal)</option>
                        <option value="#showroom">Showroom & Footer (#showroom)</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={item.targetValue}
                        onChange={(e) =>
                          updateNavItem(idx, { targetValue: e.target.value })
                        }
                        placeholder="VD: /tin-tuc/... hoặc https://..."
                        className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                      />
                    )}
                  </div>

                  <div className="md:col-span-3 flex items-center justify-end gap-1.5 pt-4 md:pt-4">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium mr-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.isVisible}
                        onChange={(e) =>
                          updateNavItem(idx, { isVisible: e.target.checked })
                        }
                        className="accent-[#9E1B1E]"
                      />
                      <span>Hiện</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => moveNavItem(idx, -1)}
                      disabled={idx === 0}
                      title="Chuyển lên"
                      className="p-1.5 border border-[#E5E2DC] bg-white rounded-sm disabled:opacity-40 cursor-pointer hover:border-[#1A1A18]"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveNavItem(idx, 1)}
                      disabled={idx === draft.headerConfig.navItems.length - 1}
                      title="Chuyển xuống"
                      className="p-1.5 border border-[#E5E2DC] bg-white rounded-sm disabled:opacity-40 cursor-pointer hover:border-[#1A1A18]"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNavItem(idx)}
                      title="Xóa mục menu"
                      className="p-1.5 border border-red-200 bg-white text-red-600 rounded-sm cursor-pointer hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: HOMEPAGE SECTION HEADINGS & TABS
         ===================================================================== */}
      {activeTab === 'sections' && (
        <div className="space-y-6">
          {/* Quick Links to Content Modules */}
          <div className="bg-[#F2EFE9] border border-[#E5E2DC] p-4 rounded-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-medium text-[#1A1A18]">
              Mẹo: Để chỉnh sửa Banner đầu trang, Video hoặc nội dung từng Bài viết / Sản phẩm, bạn có thể chuyển nhanh tới:
            </span>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/admin/hero-video"
                className="px-3 py-1.5 bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] font-semibold rounded-sm"
              >
                Hero & Video →
              </Link>
              <Link
                to="/admin/brands"
                className="px-3 py-1.5 bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] font-semibold rounded-sm"
              >
                Danh mục Hãng →
              </Link>
              <Link
                to="/admin/articles"
                className="px-3 py-1.5 bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] font-semibold rounded-sm"
              >
                Bài viết Tạp chí →
              </Link>
            </div>
          </div>

          {/* Section 02: Brands */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Khối 02 — Thương hiệu Phân phối
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.sectionsConfig.brandsVisible}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        brandsVisible: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#9E1B1E]"
                />
                <span>Hiển thị khối này</span>
              </label>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Nhãn phụ phía trên (Eyebrow)
                </label>
                <input
                  type="text"
                  value={draft.sectionsConfig.brandsEyebrow}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        brandsEyebrow: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Tiêu đề chính
                </label>
                <input
                  type="text"
                  value={draft.sectionsConfig.brandsTitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        brandsTitle: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Mô tả góc phải
                </label>
                <input
                  type="text"
                  value={draft.sectionsConfig.brandsSubtitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        brandsSubtitle: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 03: Product Catalog */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Khối 03 — Bộ sưu tập Sản phẩm & Nhãn bộ lọc
              </h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Nhãn phụ phía trên (Eyebrow)
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogEyebrow}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogEyebrow: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Tiêu đề chính
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogTitle}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogTitle: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Hậu tố bộ đếm (Hiển thị X ...)
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogCountSuffix}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogCountSuffix: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-[#E5E2DC]">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                    Tab Tất cả
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogAllTabLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogAllTabLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                    Tab iPhone
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogIphoneTabLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogIphoneTabLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                    Tab Samsung
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogSamsungTabLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogSamsungTabLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                    Tab Android
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogAndroidTabLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogAndroidTabLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-[#666560] mb-1">
                    Tab Phụ kiện
                  </label>
                  <input
                    type="text"
                    value={draft.sectionsConfig.catalogAccessoriesTabLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sectionsConfig: {
                          ...draft.sectionsConfig,
                          catalogAccessoriesTabLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 04: Tech Journal */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Khối 04 — Tạp chí Công nghệ & Đánh giá
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.sectionsConfig.journalVisible}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        journalVisible: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#9E1B1E]"
                />
                <span>Hiển thị khối này</span>
              </label>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Nhãn phụ phía trên (Eyebrow)
                </label>
                <input
                  type="text"
                  value={draft.sectionsConfig.journalEyebrow}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        journalEyebrow: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Tiêu đề chính
                </label>
                <input
                  type="text"
                  value={draft.sectionsConfig.journalTitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        journalTitle: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Mô tả góc phải
                </label>
                <input
                  type="text"
                  value={draft.sectionsConfig.journalSubtitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        journalSubtitle: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                  Nhãn nút Đọc bài
                </label>
                <input
                  type="text"
                  value={draft.sectionsConfig.journalReadMoreLabel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sectionsConfig: {
                        ...draft.sectionsConfig,
                        journalReadMoreLabel: e.target.value,
                      },
                    })
                  }
                  className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: SHOWROOM LOCATIONS
         ===================================================================== */}
      {activeTab === 'showrooms' && (
        <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
          <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Danh sách Showroom trải nghiệm ({draft.showrooms.length})
              </h2>
              <p className="text-[11px] text-[#666560] mt-0.5">
                Hiển thị ở Footer và trong biểu mẫu Đặt lịch hẹn trải nghiệm của khách hàng
              </p>
            </div>
            <button
              type="button"
              onClick={addShowroom}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Showroom</span>
            </button>
          </div>

          <div className="p-6 space-y-4">
            {draft.showrooms.map((room, idx) => (
              <div
                key={idx}
                className="p-4 border border-[#E5E2DC] rounded-sm bg-[#F9F8F6] space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1A1A18] uppercase tracking-wider">
                    Showroom #{idx + 1}
                  </span>
                  {draft.showrooms.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeShowroom(idx)}
                      className="text-xs text-red-600 hover:text-red-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa showroom</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                      Tên Showroom
                    </label>
                    <input
                      type="text"
                      value={room.name}
                      onChange={(e) =>
                        updateShowroom(idx, 'name', e.target.value)
                      }
                      className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] bg-white rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                      Địa chỉ chi tiết
                    </label>
                    <input
                      type="text"
                      value={room.address}
                      onChange={(e) =>
                        updateShowroom(idx, 'address', e.target.value)
                      }
                      className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] bg-white rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                      Số điện thoại showroom
                    </label>
                    <input
                      type="text"
                      value={room.phone}
                      onChange={(e) =>
                        updateShowroom(idx, 'phone', e.target.value)
                      }
                      className="w-full h-9 px-2.5 text-xs border border-[#E5E2DC] bg-white rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: FOOTER LABELS & POLICIES / PRIVILEGES
         ===================================================================== */}
      {activeTab === 'footer' && (
        <div className="space-y-6">
          {/* Footer Headings, Buttons & Copyright */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Tiêu đề, Nút bấm & Bản quyền dưới Chân trang (Footer)
              </h2>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Tiêu đề cột Giữa (Showroom)
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.showroomHeading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          showroomHeading: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Tiêu đề cột Phải (Chính sách)
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.policyHeading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          policyHeading: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Nhãn nút Đặt lịch ở Footer
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.bookingButtonText}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          bookingButtonText: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Nhãn nút Quản trị ở Footer
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draft.footerConfig.adminButtonText}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          footerConfig: {
                            ...draft.footerConfig,
                            adminButtonText: e.target.value,
                          },
                        })
                      }
                      className="flex-1 h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                    />
                    <label className="inline-flex items-center gap-1 text-xs whitespace-nowrap cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.footerConfig.showAdminButton}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            footerConfig: {
                              ...draft.footerConfig,
                              showAdminButton: e.target.checked,
                            },
                          })
                        }
                        className="accent-[#9E1B1E]"
                      />
                      <span>Hiện</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Nhãn trước Giờ mở cửa
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.hoursPrefix}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          hoursPrefix: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Nhãn trước Hotline
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.hotlinePrefix}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          hotlinePrefix: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Nhãn trước Email
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.emailPrefix}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          emailPrefix: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5E2DC]">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Dòng Bản quyền bên trái (Copyright)
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.copyrightText}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          copyrightText: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Dòng Ghi chú Thanh toán bên phải
                  </label>
                  <input
                    type="text"
                    value={draft.footerConfig.paymentNote}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        footerConfig: {
                          ...draft.footerConfig,
                          paymentNote: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Policies & Privileges Editor */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                  Danh sách Chính sách & Đặc quyền ({draft.policies.length})
                </h2>
                <p className="text-[11px] text-[#666560] mt-0.5">
                  Hiển thị ở cột phải Footer; khi khách bấm vào sẽ mở hộp thoại chi tiết chính sách
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      policies: DEFAULT_POLICIES.map((p) => ({
                        ...p,
                        details: [...p.details],
                      })),
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E5E2DC] bg-white text-[#666560] hover:text-[#1A1A18] rounded-sm cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục mẫu</span>
                </button>
                <button
                  type="button"
                  onClick={addPolicy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Chính sách</span>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {draft.policies.map((pol, pIdx) => (
                <div
                  key={pol.id}
                  className="p-4 border border-[#E5E2DC] bg-[#F9F8F6] rounded-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                      <FileText className="w-3.5 h-3.5 text-[#9E1B1E]" />
                      <span>Chính sách #{pIdx + 1}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => movePolicy(pIdx, -1)}
                        disabled={pIdx === 0}
                        className="p-1.5 border border-[#E5E2DC] bg-white rounded-sm disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePolicy(pIdx, 1)}
                        disabled={pIdx === draft.policies.length - 1}
                        className="p-1.5 border border-[#E5E2DC] bg-white rounded-sm disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePolicy(pIdx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-600 border border-red-200 bg-white hover:bg-red-50 rounded-sm cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                        Tiêu đề chính sách (Hiện trên Footer)
                      </label>
                      <input
                        type="text"
                        value={pol.title}
                        onChange={(e) =>
                          updatePolicy(pIdx, { title: e.target.value })
                        }
                        className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                        Mô tả tóm tắt (Mở đầu hộp thoại)
                      </label>
                      <input
                        type="text"
                        value={pol.summary}
                        onChange={(e) =>
                          updatePolicy(pIdx, { summary: e.target.value })
                        }
                        className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold uppercase text-[#666560]">
                        Các điều khoản chi tiết ({pol.details.length} mục)
                      </label>
                      <button
                        type="button"
                        onClick={() => addPolicyDetail(pIdx)}
                        className="text-xs font-semibold text-[#9E1B1E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Thêm dòng điều khoản</span>
                      </button>
                    </div>
                    {pol.details.map((line, dIdx) => (
                      <div key={dIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={line}
                          onChange={(e) =>
                            updatePolicyDetail(pIdx, dIdx, e.target.value)
                          }
                          className="flex-1 h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                        />
                        {pol.details.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePolicyDetail(pIdx, dIdx)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-sm cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 6: ONLINE PAYMENT & ACB WEBHOOK CALLBACK
         ===================================================================== */}
      {activeTab === 'payment' && <PaymentSettingsTab />}

      {/* Bottom Save Button */}
      {activeTab !== 'payment' && (
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving || isLoading}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Đang lưu...' : 'Lưu toàn bộ cài đặt'}</span>
          </button>
        </div>
      )}
    </form>
  );
}
