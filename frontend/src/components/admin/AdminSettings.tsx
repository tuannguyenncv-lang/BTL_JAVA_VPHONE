import React, { useEffect, useState, useCallback } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { apiGetSettings, apiSaveSettings } from '../../services/api';
import type { ShowroomLocation, StoreInfo } from '../../types/cms';

const DEFAULT_STORE_INFO: StoreInfo = {
  brandName: 'VPHONE BOUTIQUE',
  philosophy: 'Định hình đẳng cấp trải nghiệm flagship tại Việt Nam với sản phẩm tuyển chọn, bảo hành đặc quyền và giao dịch minh bạch.',
  showrooms: [
    {
      name: 'Showroom Tràng Tiền Luxury',
      address: '24 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội',
      phone: '1800 6868 (Ext: 101)',
    },
    {
      name: 'Showroom Landmark Central',
      address: 'Tầng 1 Landmark 81, Quận Bình Thạnh, TP. Hồ Chí Minh',
      phone: '1800 6868 (Ext: 102)',
    },
  ],
  hours: '08:30 - 21:30 (Thứ 2 - Chủ Nhật)',
  hotline: '1800 6868',
  zaloLabel: '0988 888 999',
  email: 'concierge@vphone.vn',
  policies: [],
};

export function AdminSettings() {
  const [draft, setDraft] = useState<StoreInfo>(DEFAULT_STORE_INFO);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetSettings();
      if (res.success && res.data) {
        setDraft(res.data);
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
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const updateShowroom = (
    idx: number,
    field: keyof ShowroomLocation,
    val: string,
  ) => {
    setDraft((prev) => ({
      ...prev,
      showrooms: prev.showrooms.map((room, i) =>
        i === idx ? { ...room, [field]: val } : room,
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

  return (
    <form onSubmit={handleSave} className="space-y-6 w-full">
      {saved && (
        <div className="bg-[#1A1A18] text-white px-4 py-3 text-xs font-semibold rounded-sm flex items-center gap-2">
          <Check className="w-4 h-4 text-[#9E1B1E]" />
          <span>Đã lưu thông tin cửa hàng & hệ thống showroom thành công.</span>
        </div>
      )}

      <div className="bg-white border border-[#E5E2DC] rounded-sm p-6 space-y-5 w-full">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18] border-b border-[#E5E2DC] pb-4">
          Thông tin Thương hiệu & Liên hệ
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="store-brand"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Tên thương hiệu
            </label>
            <input
              id="store-brand"
              type="text"
              value={draft.brandName}
              onChange={(e) =>
                setDraft({ ...draft, brandName: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>
          <div>
            <label
              htmlFor="store-hours"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Giờ mở cửa
            </label>
            <input
              id="store-hours"
              type="text"
              value={draft.hours}
              onChange={(e) => setDraft({ ...draft, hours: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="store-hotline"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Hotline hỗ trợ
            </label>
            <input
              id="store-hotline"
              type="text"
              value={draft.hotline}
              onChange={(e) => setDraft({ ...draft, hotline: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>
          <div>
            <label
              htmlFor="store-zalo"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Số Zalo tư vấn
            </label>
            <input
              id="store-zalo"
              type="text"
              value={draft.zaloLabel}
              onChange={(e) =>
                setDraft({ ...draft, zaloLabel: e.target.value })
              }
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>
          <div>
            <label
              htmlFor="store-email"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Email chăm sóc khách hàng
            </label>
            <input
              id="store-email"
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full h-10 px-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="store-philosophy"
            className="block text-xs font-semibold uppercase tracking-wider mb-1"
          >
            Triết lý thương hiệu & Cam kết dịch vụ
          </label>
          <textarea
            id="store-philosophy"
            rows={3}
            value={draft.philosophy}
            onChange={(e) =>
              setDraft({ ...draft, philosophy: e.target.value })
            }
            className="w-full p-3 text-sm border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
          />
        </div>
      </div>

      {/* Showrooms */}
      <div className="bg-white border border-[#E5E2DC] rounded-sm p-6 space-y-4 w-full">
        <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
              Danh sách Showroom trải nghiệm ({draft.showrooms.length})
            </h2>
            <p className="text-xs text-[#666560] mt-0.5">
              Địa điểm khách hàng có thể đặt lịch hẹn trải nghiệm thiết bị trực tiếp
            </p>
          </div>
          <button
            type="button"
            onClick={addShowroom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E5E2DC] hover:border-[#9E1B1E] text-[#1A1A18] hover:text-[#9E1B1E] rounded-sm cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm Showroom</span>
          </button>
        </div>

        <div className="space-y-4">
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

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving || isLoading}
          className="px-6 py-2.5 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer disabled:opacity-50 transition-colors"
        >
          {isSaving ? 'Đang lưu...' : 'Lưu toàn bộ cài đặt'}
        </button>
      </div>
    </form>
  );
}
