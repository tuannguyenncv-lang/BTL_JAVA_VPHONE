import React, { useState } from 'react';
import { Calendar, MessageSquare, Phone, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function FloatingContact() {
  const { cmsState, setIsBookingOpen } = useStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2">
      {open && (
        <div
          role="dialog"
          aria-label="Liên hệ nhanh VPhone"
          className="w-72 bg-white border border-[#E5E2DC] shadow-lg rounded-sm p-4 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2.5">
            <span className="text-xs font-bold tracking-wider uppercase text-[#1A1A18]">
              Hỗ trợ VIP 24/7
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng hộp thoại liên hệ"
              className="text-[#666560] hover:text-[#1A1A18] p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <a
            href={`tel:${cmsState.storeInfo.hotline.replace(/\s+/g, '')}`}
            className="flex items-center gap-3 p-2.5 border border-[#E5E2DC] hover:border-[#9E1B1E] rounded-sm transition-colors"
          >
            <Phone className="w-4 h-4 text-[#9E1B1E] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#1A1A18] tabular-nums">
                Hotline: {cmsState.storeInfo.hotline}
              </p>
              <p className="text-[11px] text-[#666560]">Miễn phí cước gọi</p>
            </div>
          </a>

          <a
            href={`mailto:${cmsState.storeInfo.email}?subject=Tu%20van%20Flagship%20VPhone`}
            className="flex items-center gap-3 p-2.5 border border-[#E5E2DC] hover:border-[#9E1B1E] rounded-sm transition-colors"
          >
            <MessageSquare className="w-4 h-4 text-[#9E1B1E] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#1A1A18]">
                {cmsState.storeInfo.zaloLabel}
              </p>
              <p className="text-[11px] text-[#666560]">
                {cmsState.storeInfo.email}
              </p>
            </div>
          </a>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setIsBookingOpen(true);
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Đặt lịch tại Showroom</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Liên hệ nhanh Hotline hoặc Zalo"
        aria-expanded={open}
        className="inline-flex items-center justify-center gap-2 h-10 px-3 sm:px-3.5 bg-[#1A1A18] hover:bg-[#9E1B1E] text-white border border-white/15 shadow-md rounded-sm transition-colors cursor-pointer whitespace-nowrap"
      >
        <Phone className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline text-[11px] font-semibold tracking-wider uppercase">
          Hotline / Zalo
        </span>
      </button>
    </div>
  );
}
