import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, ShieldCheck, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  computeVariantPrice,
  formatVND,
  makeCartItemKey,
} from '../../utils/storeLogic';
import { SmartImage } from '../SmartImage';

export function ProductDetailModal() {
  const { selectedProduct, setSelectedProduct, addToCart } = useStore();
  const [storage, setStorage] = useState('');
  const [colorIdx, setColorIdx] = useState(0);

  useEffect(() => {
    if (selectedProduct) {
      setStorage(selectedProduct.storages[0] || '');
      setColorIdx(0);
    }
  }, [selectedProduct]);

  useEffect(() => {
    if (!selectedProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProduct, setSelectedProduct]);

  if (!selectedProduct) return null;

  const activeStorage = storage || selectedProduct.storages[0] || '';
  const activeColor = selectedProduct.colors[colorIdx] ?? {
    name: '',
    hex: '#1A1A18',
  };
  const price = computeVariantPrice(
    selectedProduct.price,
    activeStorage,
    selectedProduct.storages,
    selectedProduct.variantPrices,
  );
  const originalPrice = selectedProduct.originalPrice
    ? computeVariantPrice(
        selectedProduct.originalPrice,
        activeStorage,
        selectedProduct.storages,
        selectedProduct.variantOriginalPrices,
      )
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => setSelectedProduct(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chi tiết ${selectedProduct.name}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white border border-[#E5E2DC] rounded-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 my-auto"
      >
        {/* Left Image */}
        <div className="md:col-span-5 bg-[#F2EFE9] border-b md:border-b-0 md:border-r border-[#E5E2DC] min-h-[280px]">
          <SmartImage
            src={selectedProduct.image}
            alt={selectedProduct.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Right Details */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#9E1B1E]">
                  {selectedProduct.brand}
                  {selectedProduct.statusNote
                    ? ` · ${selectedProduct.statusNote}`
                    : ''}
                </p>
                <h2 className="text-2xl font-bold text-[#1A1A18]">
                  {selectedProduct.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Đóng chi tiết sản phẩm"
                className="p-1.5 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold text-[#9E1B1E] tabular-nums">
                  {formatVND(price)}
                </span>
                {originalPrice && originalPrice > price && (
                  <span className="text-sm text-[#666560] line-through tabular-nums">
                    {formatVND(originalPrice)}
                  </span>
                )}
              </div>
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-sm border ${
                  (selectedProduct.stockQuantity ?? (selectedProduct.inStock ? 10 : 0)) > 0 && selectedProduct.inStock
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {(selectedProduct.stockQuantity ?? (selectedProduct.inStock ? 10 : 0)) > 0 && selectedProduct.inStock
                  ? `Còn ${selectedProduct.stockQuantity ?? 10} sản phẩm`
                  : 'Tạm hết hàng'}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#666560]">
              {selectedProduct.description}
            </p>

            {/* Storage */}
            {selectedProduct.storages.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#1A1A18]">
                  Phiên bản dung lượng
                </span>
                <div className="flex flex-wrap gap-2">
                  {selectedProduct.storages.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStorage(s)}
                      className={`px-3.5 py-2 text-xs font-semibold border rounded-sm cursor-pointer transition-colors ${
                        activeStorage === s
                          ? 'border-[#1A1A18] bg-[#1A1A18] text-white'
                          : 'border-[#E5E2DC] bg-[#F9F8F6] text-[#1A1A18] hover:border-[#1A1A18]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Colors */}
            {selectedProduct.colors.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#1A1A18]">
                  Màu sắc: <strong className="font-bold">{activeColor.name}</strong>
                </span>
                <div className="flex items-center gap-2.5">
                  {selectedProduct.colors.map((c, idx) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setColorIdx(idx)}
                      aria-label={`Chọn màu ${c.name}`}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        idx === colorIdx
                          ? 'ring-2 ring-[#9E1B1E] ring-offset-2 border-[#1A1A18]'
                          : 'border-[#D5D1C8]'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Specs */}
            {selectedProduct.specs.length > 0 && (
              <div className="border-t border-[#E5E2DC] pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1A1A18]">
                  Thông số nổi bật
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                  {selectedProduct.specs.map((spec) => (
                    <div key={spec.label} className="flex justify-between gap-2 py-1 border-b border-[#E5E2DC]/60">
                      <dt className="text-[#666560]">{spec.label}</dt>
                      <dd className="font-semibold text-[#1A1A18] text-right">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E5E2DC] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-xs text-[#666560]">
              <ShieldCheck className="w-4 h-4 text-[#9E1B1E] shrink-0" />
              <span>Nguyên seal chính hãng · VIP 1 đổi 1</span>
            </p>
            <button
              type="button"
              disabled={!selectedProduct.inStock || (selectedProduct.stockQuantity ?? 10) <= 0}
              onClick={() => {
                const res = addToCart(
                  {
                    key: makeCartItemKey(
                      selectedProduct.id,
                      activeStorage,
                      activeColor.name,
                    ),
                    productId: selectedProduct.id,
                    name: selectedProduct.name,
                    brand: selectedProduct.brand,
                    image: selectedProduct.image,
                    storage: activeStorage,
                    colorName: activeColor.name,
                    colorHex: activeColor.hex,
                    unitPrice: price,
                  },
                  true,
                );
                if (res.ok) {
                  setSelectedProduct(null);
                } else {
                  setSelectedProduct(null);
                  // CartDrawer / StoreContext cartNotice will display if opened, or open CartDrawer so user sees the stock warning
                }
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {selectedProduct.inStock ? 'Thêm vào giỏ hàng' : 'Tạm hết hàng'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ArticleModal() {
  const { selectedArticle, setSelectedArticle } = useStore();

  useEffect(() => {
    if (!selectedArticle) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedArticle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedArticle, setSelectedArticle]);

  if (!selectedArticle) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => setSelectedArticle(null)}
    >
      <article
        role="dialog"
        aria-modal="true"
        aria-label={selectedArticle.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm overflow-hidden my-auto max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 bg-white border-b border-[#E5E2DC] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#666560]">
            <span className="font-semibold text-[#9E1B1E]">
              {selectedArticle.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{selectedArticle.readTime}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{selectedArticle.publishedAt}</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedArticle(null)}
            aria-label="Đóng bài viết"
            className="p-1.5 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 sm:p-10 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1A1A18] leading-tight text-balance">
            {selectedArticle.title}
          </h2>
          <p className="text-xs font-medium text-[#666560]">
            {selectedArticle.author}
          </p>

          <div className="aspect-video w-full border border-[#E5E2DC] overflow-hidden bg-[#F2EFE9]">
            <SmartImage
              src={selectedArticle.image}
              alt={selectedArticle.title}
              className="w-full h-full object-cover"
            />
          </div>

          <p className="text-base font-medium text-[#1A1A18] leading-relaxed">
            {selectedArticle.excerpt}
          </p>

          <div className="space-y-4 text-[15px] leading-[1.75] text-[#4A4945]">
            {selectedArticle.content.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}

export function BookingModal() {
  const { cmsState, isBookingOpen, setIsBookingOpen, bookAppointment } =
    useStore();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [showroom, setShowroom] = useState(
    cmsState.storeInfo.showrooms[0]?.name || 'VPhone Flagship — Quận 1',
  );
  const [productInterest, setProductInterest] = useState(
    cmsState.products[0]?.name || 'iPhone 17 Pro Max 256GB',
  );
  const [date, setDate] = useState('2026-11-20');
  const [timeSlot, setTimeSlot] = useState('10:00 – 11:00');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isBookingOpen) {
      setSubmitted(false);
      setError('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsBookingOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBookingOpen, setIsBookingOpen]);

  if (!isBookingOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2 || customerPhone.trim().length < 9) {
      setError('Vui lòng nhập đầy đủ họ tên và số điện thoại hợp lệ.');
      return;
    }
    bookAppointment({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      showroom,
      productInterest,
      date,
      timeSlot,
      note: note.trim() || undefined,
    });
    setSubmitted(true);
    setError('');
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      onClick={() => setIsBookingOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Đặt lịch trải nghiệm tại Showroom"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm overflow-hidden my-auto"
      >
        <div className="px-6 py-4 bg-white border-b border-[#E5E2DC] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#9E1B1E]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
              Đặt Lịch Trải Nghiệm Showroom
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsBookingOpen(false)}
            aria-label="Đóng đặt lịch"
            className="p-1 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="bg-white border border-[#E5E2DC] p-6 text-center space-y-4 rounded-sm">
              <CheckCircle2 className="w-8 h-8 text-[#9E1B1E] mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1A1A18]">
                  Đã ghi nhận lịch hẹn VIP
                </h3>
                <p className="text-xs text-[#666560] leading-relaxed">
                  Chuyên viên VPhone tại {showroom} sẽ chuẩn bị sẵn thiết bị{' '}
                  <strong>{productInterest}</strong> và liên hệ xác nhận trong
                  15 phút.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBookingOpen(false)}
                className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#1A1A18] hover:bg-[#9E1B1E] text-white rounded-sm cursor-pointer"
              >
                Hoàn tất
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-[#9E1B1E]/10 border border-[#9E1B1E] text-xs font-medium text-[#9E1B1E] rounded-sm">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="book-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1"
                  >
                    Họ và tên *
                  </label>
                  <input
                    id="book-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Trần Minh Quân"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-phone"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1"
                  >
                    Số điện thoại *
                  </label>
                  <input
                    id="book-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0909888777"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="book-showroom"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1"
                >
                  Showroom trải nghiệm
                </label>
                <select
                  id="book-showroom"
                  value={showroom}
                  onChange={(e) => setShowroom(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                >
                  {cmsState.storeInfo.showrooms.map((room) => (
                    <option key={room.name} value={room.name}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="book-product"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1"
                >
                  Thiết bị muốn trải nghiệm
                </label>
                <select
                  id="book-product"
                  value={productInterest}
                  onChange={(e) => setProductInterest(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                >
                  {cmsState.products
                    .filter((p) => p.isVisible)
                    .map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="book-date"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1"
                  >
                    Ngày hẹn
                  </label>
                  <input
                    id="book-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-slot"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1"
                  >
                    Khung giờ
                  </label>
                  <select
                    id="book-slot"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm tabular-nums"
                  >
                    <option value="09:00 – 10:00">09:00 – 10:00</option>
                    <option value="10:00 – 11:00">10:00 – 11:00</option>
                    <option value="14:00 – 15:00">14:00 – 15:00</option>
                    <option value="16:00 – 17:00">16:00 – 17:00</option>
                    <option value="19:00 – 20:00">19:00 – 20:00</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="book-note"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1"
                >
                  Yêu cầu riêng (Tùy chọn)
                </label>
                <input
                  id="book-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Tư vấn thu cũ đổi mới iPhone 15 Pro..."
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 text-xs font-semibold uppercase tracking-[0.14em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors"
              >
                Xác nhận đặt lịch
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function PolicyModal() {
  const { activePolicy, setActivePolicy } = useStore();

  useEffect(() => {
    if (!activePolicy) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePolicy(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePolicy, setActivePolicy]);

  if (!activePolicy) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => setActivePolicy(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activePolicy.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white border border-[#E5E2DC] rounded-sm p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9E1B1E]">
              Chính sách VPhone
            </p>
            <h2 className="text-xl font-bold text-[#1A1A18] mt-1">
              {activePolicy.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActivePolicy(null)}
            aria-label="Đóng chính sách"
            className="p-1 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm font-medium text-[#1A1A18]">
          {activePolicy.summary}
        </p>

        <ul className="space-y-3 text-sm text-[#666560] leading-relaxed">
          {activePolicy.details.map((line, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="text-[#9E1B1E] font-bold">·</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => setActivePolicy(null)}
            className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#1A1A18] hover:bg-[#9E1B1E] text-white rounded-sm cursor-pointer transition-colors"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
