import React, { useEffect, useState } from 'react';
import { ArrowUp, Calendar, MessageSquare, Phone, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { normalizeStoreInfo } from '../../utils/storefrontDefaults';
import { useSmoothScroll } from '../SmoothScrollProvider';

export function FloatingContact() {
  const { cmsState, setIsBookingOpen } = useStore();
  const { scrollToTarget } = useSmoothScroll();
  const [open, setOpen] = useState(false);
  const [showGoTop, setShowGoTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowGoTop(window.scrollY > 320);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const info = normalizeStoreInfo(cmsState.storeInfo);
  const { floatingConfig } = info;

  const zaloOrMailHref = floatingConfig.zaloUrl
    ? floatingConfig.zaloUrl
    : `mailto:${info.email}?subject=Tu%20van%20Flagship%20VPhone`;

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2">
      {floatingConfig.isVisible && open && (
        <div
          role="dialog"
          aria-label="Liên hệ nhanh VPhone"
          className="w-72 bg-white border border-[#E5E2DC] shadow-lg rounded-sm p-4 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-[#E5E2DC] pb-2.5">
            <span className="text-xs font-bold tracking-wider uppercase text-[#1A1A18]">
              {floatingConfig.dialogTitle}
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
            href={`tel:${info.hotline.replace(/\s+/g, '')}`}
            className="flex items-center gap-3 p-2.5 border border-[#E5E2DC] hover:border-[#9E1B1E] rounded-sm transition-colors"
          >
            <Phone className="w-4 h-4 text-[#9E1B1E] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#1A1A18] tabular-nums">
                Hotline: {info.hotline}
              </p>
              <p className="text-[11px] text-[#666560]">
                {floatingConfig.hotlineSubtext}
              </p>
            </div>
          </a>

          <a
            href={zaloOrMailHref}
            target={floatingConfig.zaloUrl ? '_blank' : undefined}
            rel={floatingConfig.zaloUrl ? 'noopener noreferrer' : undefined}
            className="flex items-center gap-3 p-2.5 border border-[#E5E2DC] hover:border-[#9E1B1E] rounded-sm transition-colors"
          >
            <MessageSquare className="w-4 h-4 text-[#9E1B1E] shrink-0" />
            <div>
              <p className="text-xs font-bold text-[#1A1A18]">{info.zaloLabel}</p>
              <p className="text-[11px] text-[#666560]">{info.email}</p>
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
            <span>{floatingConfig.bookingButtonText}</span>
          </button>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => scrollToTarget(0)}
          aria-label="Lên đầu trang"
          title="Lên đầu trang"
          className={`inline-flex items-center justify-center w-10 h-10 bg-white hover:bg-[#9E1B1E] text-[#1A1A18] hover:text-white border border-[#E5E2DC] shadow-md rounded-sm transition-all duration-300 cursor-pointer ${
            showGoTop
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <ArrowUp className="w-4 h-4" />
        </button>

        {floatingConfig.isVisible && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Liên hệ nhanh Hotline hoặc Zalo"
            aria-expanded={open}
            className="inline-flex items-center justify-center gap-2 h-10 px-3 sm:px-3.5 bg-[#1A1A18] hover:bg-[#9E1B1E] text-white border border-white/15 shadow-md rounded-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Phone className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline text-[11px] font-semibold tracking-wider uppercase">
              {floatingConfig.buttonLabel}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
