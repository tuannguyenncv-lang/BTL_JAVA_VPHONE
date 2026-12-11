import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  LogIn,
  MapPin,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import type { Order, PaymentMethod } from '../../types/cms';
import {
  FREE_EXPRESS_THRESHOLD,
  formatVND,
  validateCheckoutForm,
} from '../../utils/storeLogic';
import {
  apiGetOrderStatus,
  apiGetPaymentConfig,
  type PaymentBankConfig,
} from '../../api';
import { SmartImage } from '../SmartImage';

const DEFAULT_BANK_CONFIG: PaymentBankConfig = {
  bankId: 'ACB',
  bankName: 'Ngân hàng TMCP Á Châu (ACB)',
  accountNumber: '',
  accountName: 'CONG TY VPHONE BOUTIQUE',
  provider: 'sepay',
  transferPrefix: 'VPHONE',
  webhookPath: '/api/payments/webhook',
  webhookSecretConfigured: false,
  isAccountConfigured: false,
};

export function CartDrawer() {
  const {
    cmsState,
    cart,
    cartTotals,
    isCartOpen,
    setIsCartOpen,
    cartNotice,
    setCartNotice,
    getAvailableStock,
    updateCartQty,
    removeFromCart,
    placeOrder,
  } = useStore();
  const { customer, isAuthModalOpen, openAuthModal, openAccountModal, refreshCustomer } = useCustomerAuth();
  const pendingCheckoutRef = useRef(false);

  const [step, setStep] = useState<'cart' | 'checkout' | 'review' | 'payment' | 'success'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingMethod, setShippingMethod] = useState<'Giao hỏa tốc 2H' | 'Nhận tại showroom'>('Giao hỏa tốc 2H');
  const [selectedShowroom, setSelectedShowroom] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [useTempAddress, setUseTempAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const paymentMethodTouchedRef = useRef(false);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [bankConfig, setBankConfig] = useState<PaymentBankConfig>(DEFAULT_BANK_CONFIG);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);

  const showrooms = cmsState.storeInfo?.showrooms || [];

  useEffect(() => {
    if (showrooms.length > 0 && !selectedShowroom) {
      setSelectedShowroom(`${showrooms[0].name} — ${showrooms[0].address}`);
    }
  }, [showrooms, selectedShowroom]);

  // Enforce login gate: never display checkout view while logged out, and auto-advance right after login
  useEffect(() => {
    if (!customer && step === 'checkout') {
      setStep('cart');
    }
  }, [customer, step]);

  useEffect(() => {
    if (customer && pendingCheckoutRef.current && isCartOpen) {
      pendingCheckoutRef.current = false;
      setStep('checkout');
      return;
    }
    if (!isAuthModalOpen && !customer) {
      pendingCheckoutRef.current = false;
    }
  }, [customer, isAuthModalOpen, isCartOpen]);

  // Auto-fill checkout fields from logged-in customer profile (and clear when logged out)
  useEffect(() => {
    if (!isCartOpen) return;
    if (customer) {
      setCustomerName((prev) => prev || customer.fullName || '');
      setCustomerPhone((prev) => prev || customer.phone || '');
      if (!useTempAddress) {
        setCustomerAddress((prev) => prev || customer.address || '');
      }
    } else {
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setUseTempAddress(false);
    }
  }, [isCartOpen, step, customer, useTempAddress]);

  useEffect(() => {
    if (!isCartOpen) {
      if (step === 'success' || step === 'payment') {
        setStep('cart');
        setConfirmedOrder(null);
        paymentMethodTouchedRef.current = false;
      }
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, setIsCartOpen, step]);

  // Fetch bank config when cart opens so checkout knows if VietQR is ready
  useEffect(() => {
    if (!isCartOpen) return;
    apiGetPaymentConfig()
      .then((res) => {
        if (res.success && res.data) {
          setBankConfig(res.data);
          if (res.data.isAccountConfigured && !paymentMethodTouchedRef.current) {
            setPaymentMethod('Chuyển khoản');
          }
        }
      })
      .catch(() => {});
  }, [isCartOpen, step]);

  // Auto-poll payment status every 3 seconds when waiting for bank transfer callback
  useEffect(() => {
    if (!isCartOpen || step !== 'payment' || !confirmedOrder) return;
    if (confirmedOrder.paymentStatus === 'PAID') {
      setStep('success');
      return;
    }

    const timer = window.setInterval(async () => {
      try {
        const res = await apiGetOrderStatus(confirmedOrder.orderCode);
        if (res.success && res.data && res.data.id === confirmedOrder.id) {
          if (res.data.paymentStatus === 'PAID') {
            setConfirmedOrder(res.data);
            setStep('success');
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 3000);

    return () => window.clearInterval(timer);
  }, [isCartOpen, step, confirmedOrder]);

  if (!isCartOpen) return null;

  const effectiveShippingFee =
    shippingMethod === 'Nhận tại showroom' ? 0 : cartTotals.shippingFee;
  const effectiveTotal = cartTotals.subtotal + effectiveShippingFee;

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleCheckPaymentNow = async () => {
    if (!confirmedOrder) return;
    setIsCheckingPayment(true);
    try {
      const res = await apiGetOrderStatus(confirmedOrder.orderCode);
      if (res.success && res.data && res.data.id === confirmedOrder.id) {
        setConfirmedOrder(res.data);
        if (res.data.paymentStatus === 'PAID') {
          setStep('success');
        }
      }
    } finally {
      setIsCheckingPayment(false);
    }
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const finalAddress =
      shippingMethod === 'Nhận tại showroom'
        ? `Nhận tại ${selectedShowroom || 'Showroom VPhone'}`
        : customerAddress;

    const validation = validateCheckoutForm({
      customerName,
      customerPhone,
      customerAddress: finalAddress,
      paymentMethod,
      shippingMethod,
      note,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setStep('review');
  };

  const handleSubmitOrder = async () => {
    setSubmitError(null);

    const finalAddress =
      shippingMethod === 'Nhận tại showroom'
        ? `Nhận tại ${selectedShowroom || 'Showroom VPhone'}`
        : customerAddress;

    setIsSubmitting(true);
    try {
      const created = await placeOrder({
        customerId: customer?.id,
        customerName,
        customerPhone,
        customerAddress: finalAddress,
        paymentMethod,
        shippingMethod,
        note,
      });

      if (customer) {
        refreshCustomer().catch(() => {});
      }

      setConfirmedOrder(created);
      setErrors({});
      setNote('');

      if (paymentMethod === 'Chuyển khoản') {
        setStep('payment');
      } else {
        setStep('success');
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Đặt hàng không thành công. Vui lòng thử lại.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const memoPrefix = (bankConfig.transferPrefix || 'VPHONE').trim().toUpperCase();
  const transferMemo = confirmedOrder
    ? `${memoPrefix} ${confirmedOrder.orderCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}`
    : '';
  const hasBankAccount = Boolean(bankConfig.accountNumber && bankConfig.accountNumber.trim());
  const vietQrUrl = confirmedOrder && hasBankAccount
    ? `https://img.vietqr.io/image/${bankConfig.bankId}-${bankConfig.accountNumber}-compact2.png?amount=${Math.round(
        confirmedOrder.totalAmount,
      )}&addInfo=${encodeURIComponent(transferMemo)}&accountName=${encodeURIComponent(
        bankConfig.accountName,
      )}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={() => setIsCartOpen(false)}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Giỏ hàng VPhone"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] h-full bg-[#F9F8F6] border-l border-[#E5E2DC] flex flex-col justify-between shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E5E2DC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#9E1B1E]" />
            <h2 className="text-sm font-bold tracking-[0.12em] uppercase text-[#1A1A18]">
              {step === 'cart' && `Giỏ hàng (${cartTotals.itemCount})`}
              {step === 'checkout' && 'Thông tin giao hàng'}
              {step === 'review' && 'Kiểm tra thông tin đặt hàng'}
              {step === 'payment' && 'Thanh toán chuyển khoản'}
              {step === 'success' && 'Xác nhận đơn hàng'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Đóng giỏ hàng"
            className="p-1.5 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* STEP 3: ONLINE PAYMENT VIETQR + AUTO CALLBACK POLLING */}
          {step === 'payment' && confirmedOrder && (
            <div className="bg-white border border-[#E5E2DC] p-5 rounded-sm space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#9E1B1E]">
                    Đơn hàng #{confirmedOrder.orderCode}
                  </p>
                  <h3 className="text-base font-bold text-[#1A1A18] mt-0.5">
                    Quét mã VietQR để thanh toán
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-sm shrink-0">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  Chờ chuyển khoản
                </span>
              </div>

              {/* Dynamic VietQR Image */}
              {hasBankAccount ? (
                <div className="bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm p-4 flex flex-col items-center">
                  <div className="w-56 h-56 bg-white p-2 border border-[#E5E2DC] rounded-sm flex items-center justify-center overflow-hidden">
                    <img
                      src={vietQrUrl}
                      alt={`Mã QR thanh toán ${confirmedOrder.orderCode}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-[11px] text-[#666560] mt-2.5 text-center flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-[#9E1B1E]" />
                    <span>
                      Tự động xác nhận qua Callback {bankConfig.bankId} (kiểm tra mỗi 3 giây)
                    </span>
                  </p>
                </div>
              ) : (
                <div className="bg-amber-50 border border-amber-200 rounded-sm p-4 text-xs text-amber-900 space-y-1">
                  <p className="font-bold">Chưa cấu hình Số tài khoản {bankConfig.bankId}</p>
                  <p>
                    Vào Quản trị → Thông tin cửa hàng → Tab Thanh toán Online ({bankConfig.bankId}) để nhập số tài khoản nhận VietQR.
                  </p>
                </div>
              )}

              {/* Bank Transfer Details with Copy */}
              <div className="border border-[#E5E2DC] rounded-sm divide-y divide-[#E5E2DC] text-xs">
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#666560]">Ngân hàng</span>
                  <strong className="text-[#1A1A18]">
                    {bankConfig.bankName} ({bankConfig.bankId})
                  </strong>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#666560]">Số tài khoản</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('stk', bankConfig.accountNumber)}
                    className="inline-flex items-center gap-1.5 font-bold text-[#1A1A18] tabular-nums hover:text-[#9E1B1E] cursor-pointer"
                  >
                    <span>{bankConfig.accountNumber}</span>
                    {copiedField === 'stk' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#666560]" />
                    )}
                  </button>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#666560]">Chủ tài khoản</span>
                  <strong className="text-[#1A1A18]">{bankConfig.accountName}</strong>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#666560]">Số tiền</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('amount', String(Math.round(confirmedOrder.totalAmount)))}
                    className="inline-flex items-center gap-1.5 font-bold text-[#9E1B1E] tabular-nums hover:underline cursor-pointer"
                  >
                    <span>{formatVND(confirmedOrder.totalAmount)}</span>
                    {copiedField === 'amount' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#666560]" />
                    )}
                  </button>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#F9F8F6]">
                  <span className="text-[#666560]">Nội dung CK *</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('memo', transferMemo)}
                    className="inline-flex items-center gap-1.5 font-bold text-[#9E1B1E] tracking-wide hover:underline cursor-pointer"
                  >
                    <span>{transferMemo}</span>
                    {copiedField === 'memo' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#9E1B1E]" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={isCheckingPayment}
                  onClick={handleCheckPaymentNow}
                  className="w-full py-3 text-xs font-semibold uppercase tracking-[0.12em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingPayment ? 'animate-spin' : ''}`} />
                  <span>{isCheckingPayment ? 'Đang kiểm tra...' : 'Tôi đã chuyển khoản (Kiểm tra ngay)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep('success')}
                  className="w-full py-2.5 text-xs font-semibold text-[#666560] hover:text-[#1A1A18] border border-[#E5E2DC] rounded-sm cursor-pointer transition-colors"
                >
                  Thanh toán sau (Xem thông tin đơn hàng)
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: SUCCESS */}
          {step === 'success' && confirmedOrder ? (
            <div className="bg-white border border-[#E5E2DC] p-6 rounded-sm space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className={`w-6 h-6 shrink-0 mt-0.5 ${
                    confirmedOrder.paymentStatus === 'PAID' ? 'text-emerald-600' : 'text-[#9E1B1E]'
                  }`}
                />
                <div className="space-y-1">
                  <p
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      confirmedOrder.paymentStatus === 'PAID' ? 'text-emerald-700' : 'text-[#9E1B1E]'
                    }`}
                  >
                    {confirmedOrder.paymentStatus === 'PAID'
                      ? 'Thanh toán & Đặt hàng thành công'
                      : 'Đặt hàng thành công'}
                  </p>
                  <h3 className="text-lg font-bold text-[#1A1A18]">
                    Đơn hàng #{confirmedOrder.orderCode} đã được ghi nhận
                  </h3>
                </div>
              </div>

              <div className="border-t border-b border-[#E5E2DC] py-4 space-y-2 text-xs text-[#666560]">
                <p>
                  Người nhận:{' '}
                  <strong className="text-[#1A1A18]">{confirmedOrder.customerName}</strong>
                </p>
                <p>
                  Điện thoại:{' '}
                  <strong className="text-[#1A1A18] tabular-nums">{confirmedOrder.customerPhone}</strong>
                </p>
                <p>
                  Hình thức nhận:{' '}
                  <strong className="text-[#1A1A18]">
                    {confirmedOrder.shippingMethod || 'Giao hỏa tốc 2H'}
                  </strong>
                </p>
                <p>
                  Địa chỉ:{' '}
                  <strong className="text-[#1A1A18]">{confirmedOrder.customerAddress}</strong>
                </p>
                <p>
                  Thanh toán:{' '}
                  <strong className="text-[#1A1A18]">{confirmedOrder.paymentMethod}</strong>{' '}
                  <span
                    className={`ml-1 inline-block px-2 py-0.5 text-[10px] font-semibold rounded-sm ${
                      confirmedOrder.paymentStatus === 'PAID'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {confirmedOrder.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                  </span>
                </p>
                {confirmedOrder.paymentRef && (
                  <p>
                    Mã giao dịch:{' '}
                    <strong className="text-[#1A1A18] tabular-nums">{confirmedOrder.paymentRef}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-2">
                {confirmedOrder.items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between text-xs">
                    <span className="text-[#1A1A18] truncate pr-3">
                      {item.quantity}× {item.name}
                      {item.storage ? ` (${item.storage})` : ''}
                    </span>
                    <span className="font-semibold text-[#1A1A18] tabular-nums shrink-0">
                      {formatVND(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-3 border-t border-[#E5E2DC] text-sm font-bold">
                  <span>Tổng thanh toán</span>
                  <span className="text-[#9E1B1E] tabular-nums">
                    {formatVND(confirmedOrder.totalAmount)}
                  </span>
                </div>
              </div>

              {confirmedOrder.paymentMethod === 'Chuyển khoản' &&
                confirmedOrder.paymentStatus !== 'PAID' &&
                confirmedOrder.status !== 'Đã hủy' && (
                  <button
                    type="button"
                    onClick={() => setStep('payment')}
                    className="w-full py-2.5 text-xs font-semibold uppercase tracking-wider border border-[#9E1B1E] text-[#9E1B1E] hover:bg-[#9E1B1E] hover:text-white rounded-sm cursor-pointer transition-colors"
                  >
                    Mở lại mã QR thanh toán
                  </button>
                )}

              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="w-full py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#1A1A18] text-white hover:bg-[#9E1B1E] transition-colors rounded-sm cursor-pointer"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : step === 'cart' ? (
            cart.length === 0 ? (
              <div className="py-20 text-center space-y-4">
                <ShoppingBag className="w-10 h-10 text-[#666560]/50 mx-auto stroke-[1.25]" />
                <p className="text-sm text-[#666560]">
                  Giỏ hàng của bạn đang trống.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider border border-[#1A1A18] text-[#1A1A18] hover:bg-[#1A1A18] hover:text-white transition-colors rounded-sm cursor-pointer"
                >
                  Khám phá sản phẩm
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {cartNotice && (
                  <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm flex items-center justify-between gap-2">
                    <span>{cartNotice}</span>
                    <button
                      type="button"
                      onClick={() => setCartNotice(null)}
                      className="text-red-500 hover:text-red-700 font-semibold shrink-0 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                )}
                {cartTotals.subtotal < FREE_EXPRESS_THRESHOLD && (
                  <div className="bg-[#F2EFE9] border border-[#E5E2DC] px-4 py-3 text-xs text-[#1A1A18] rounded-sm">
                    Mua thêm{' '}
                    <strong className="text-[#9E1B1E] tabular-nums">
                      {formatVND(FREE_EXPRESS_THRESHOLD - cartTotals.subtotal)}
                    </strong>{' '}
                    để được <strong>miễn phí giao hỏa tốc 2H</strong>.
                  </div>
                )}

                {cart.map((item) => (
                  <div
                    key={item.key}
                    className="bg-white border border-[#E5E2DC] p-3.5 rounded-sm flex gap-3.5"
                  >
                    <div className="w-20 h-24 bg-[#F2EFE9] border border-[#E5E2DC] shrink-0 overflow-hidden">
                      <SmartImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1A1A18] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#666560] mt-0.5">
                            {[item.storage, item.colorName].filter(Boolean).join(' · ') || 'Phiên bản tiêu chuẩn'}
                          </p>
                          <p className="text-[11px] text-[#666560] mt-0.5">
                            Tồn kho:{' '}
                            <strong className="text-[#1A1A18] tabular-nums">
                              {getAvailableStock(item.productId)}
                            </strong>{' '}
                            sản phẩm
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          aria-label={`Xóa ${item.name}`}
                          className="p-1 text-[#666560] hover:text-[#9E1B1E] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center border border-[#E5E2DC] rounded-sm">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, -1)}
                            aria-label="Giảm số lượng"
                            className="p-1.5 text-[#1A1A18] hover:bg-[#F2EFE9] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, 1)}
                            aria-label="Tăng số lượng"
                            className="p-1.5 text-[#1A1A18] hover:bg-[#F2EFE9] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-bold text-[#9E1B1E] tabular-nums">
                          {formatVND(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : step === 'checkout' && customer ? (
            <form
              id="vphone-checkout-form"
              onSubmit={handleProceedToReview}
              className="space-y-4"
            >
              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-sm flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium min-w-0">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Tự điền từ tài khoản: <strong>{customer.fullName}</strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    openAccountModal('profile');
                  }}
                  className="text-[11px] font-semibold text-[#9E1B1E] hover:underline shrink-0 cursor-pointer"
                >
                  Sửa hồ sơ
                </button>
              </div>

              {submitError && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-[#9E1B1E] rounded-sm">
                  {submitError}
                </div>
              )}

              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5"
                >
                  Họ và tên người nhận *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="w-full h-11 px-3.5 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
                {errors.customerName && (
                  <p className="text-xs text-[#9E1B1E] mt-1">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5"
                >
                  Số điện thoại *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0901234567"
                  className="w-full h-11 px-3.5 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm tabular-nums"
                />
                {errors.customerPhone && (
                  <p className="text-xs text-[#9E1B1E] mt-1">{errors.customerPhone}</p>
                )}
              </div>

              {/* Delivery Method Toggle */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5">
                  Hình thức nhận hàng
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShippingMethod('Giao hỏa tốc 2H')}
                    className={`py-2.5 px-3 text-xs font-semibold border rounded-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      shippingMethod === 'Giao hỏa tốc 2H'
                        ? 'border-[#9E1B1E] bg-[#9E1B1E]/5 text-[#9E1B1E]'
                        : 'border-[#E5E2DC] bg-white text-[#1A1A18]'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Giao tận nơi (2H)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShippingMethod('Nhận tại showroom')}
                    className={`py-2.5 px-3 text-xs font-semibold border rounded-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      shippingMethod === 'Nhận tại showroom'
                        ? 'border-[#9E1B1E] bg-[#9E1B1E]/5 text-[#9E1B1E]'
                        : 'border-[#E5E2DC] bg-white text-[#1A1A18]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Nhận tại Showroom</span>
                  </button>
                </div>
              </div>

              {shippingMethod === 'Nhận tại showroom' ? (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5">
                    Chọn Showroom nhận máy *
                  </label>
                  <select
                    value={selectedShowroom}
                    onChange={(e) => setSelectedShowroom(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  >
                    {showrooms.length > 0 ? (
                      showrooms.map((s, idx) => (
                        <option key={idx} value={`${s.name} — ${s.address}`}>
                          {s.name} ({s.address})
                        </option>
                      ))
                    ) : (
                      <option value="Showroom Tràng Tiền — 24 Tràng Tiền, Hà Nội">
                        Showroom Tràng Tiền — 24 Tràng Tiền, Hà Nội
                      </option>
                    )}
                  </select>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="checkout-address"
                      className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18]"
                    >
                      Địa chỉ nhận hàng *
                    </label>
                    {customer?.address && (
                      <button
                        type="button"
                        onClick={() => {
                          if (useTempAddress) {
                            setUseTempAddress(false);
                            setCustomerAddress(customer.address || '');
                          } else {
                            setUseTempAddress(true);
                            setCustomerAddress('');
                          }
                        }}
                        className="text-[11px] font-semibold text-[#9E1B1E] hover:underline cursor-pointer"
                      >
                        {useTempAddress ? 'Dùng địa chỉ mặc định' : 'Giao địa chỉ khác (tạm thời)'}
                      </button>
                    )}
                  </div>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder={
                      useTempAddress
                        ? 'Nhập địa chỉ nhận hàng tạm thời cho đơn này...'
                        : 'Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành...'
                    }
                    className="w-full p-3.5 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                  {useTempAddress && (
                    <p className="text-[11px] text-[#666560] mt-1">
                      Đang dùng địa chỉ tạm thời cho đơn này (không làm thay đổi địa chỉ mặc định trong hồ sơ).
                    </p>
                  )}
                  {errors.customerAddress && (
                    <p className="text-xs text-[#9E1B1E] mt-1">{errors.customerAddress}</p>
                  )}
                </div>
              )}

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5">
                  Phương thức thanh toán
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      value: 'Chuyển khoản' as PaymentMethod,
                      title: 'Chuyển khoản Online VietQR',
                      desc: hasBankAccount
                        ? `Quét mã QR ${bankConfig.bankId} (${bankConfig.accountNumber}) — Tự động xác nhận ngay`
                        : 'Quét mã QR ngân hàng — Hệ thống tự động xác nhận ngay',
                      badge: hasBankAccount ? `QR ${bankConfig.bankId}` : undefined,
                    },
                    {
                      value: 'COD' as PaymentMethod,
                      title: 'Thanh toán khi nhận hàng (COD)',
                      desc: 'Kiểm tra máy & thanh toán trực tiếp cho nhân viên giao hàng',
                    },
                    {
                      value: 'Trả góp 0%' as PaymentMethod,
                      title: 'Trả góp 0% qua thẻ tín dụng',
                      desc: 'Hỗ trợ kỳ hạn 6–12 tháng tại showroom hoặc khi nhận máy',
                    },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        paymentMethodTouchedRef.current = true;
                        setPaymentMethod(opt.value);
                      }}
                      className={`p-3 text-left border rounded-sm cursor-pointer transition-colors ${
                        paymentMethod === opt.value
                          ? 'border-[#9E1B1E] bg-[#9E1B1E]/5'
                          : 'border-[#E5E2DC] bg-white hover:border-[#1A1A18]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`text-xs font-bold ${
                              paymentMethod === opt.value ? 'text-[#9E1B1E]' : 'text-[#1A1A18]'
                            }`}
                          >
                            {opt.title}
                          </span>
                          {opt.badge && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-[#9E1B1E] text-white rounded-sm">
                              <QrCode className="w-2.5 h-2.5" />
                              {opt.badge}
                            </span>
                          )}
                        </span>
                        {paymentMethod === opt.value && (
                          <Check className="w-3.5 h-3.5 text-[#9E1B1E]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#666560] mt-0.5">{opt.desc}</p>
                      {opt.value === 'Chuyển khoản' && paymentMethod === 'Chuyển khoản' && (
                        <p className="text-[11px] font-medium text-[#9E1B1E] mt-1.5 pt-1.5 border-t border-[#9E1B1E]/15">
                          Mã QR thanh toán sẽ hiển thị ngay ở bước tiếp theo sau khi bấm &ldquo;Tạo đơn &amp; Lấy mã QR&rdquo;.
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-note"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5"
                >
                  Ghi chú đơn hàng
                </label>
                <input
                  id="checkout-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Giao giờ hành chính, giữ nguyên seal, xuất VAT..."
                  className="w-full h-11 px-3.5 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
            </form>
          ) : step === 'review' && customer ? (
            <div className="space-y-4">
              {submitError && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-[#9E1B1E] rounded-sm">
                  {submitError}
                </div>
              )}

              <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-[#E5E2DC]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                    Thông tin người nhận & giao hàng
                  </h3>
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="text-[11px] font-semibold text-[#9E1B1E] hover:underline cursor-pointer"
                  >
                    Chỉnh sửa
                  </button>
                </div>
                <div className="text-xs space-y-1.5 text-[#666560]">
                  <p>
                    Người nhận: <strong className="text-[#1A1A18]">{customerName}</strong>
                  </p>
                  <p>
                    Số điện thoại: <strong className="text-[#1A1A18] tabular-nums">{customerPhone}</strong>
                  </p>
                  <p>
                    Nơi nhận hàng: <strong className="text-[#1A1A18]">{shippingMethod}</strong>
                  </p>
                  <p>
                    Địa chỉ:{' '}
                    <strong className="text-[#1A1A18]">
                      {shippingMethod === 'Nhận tại showroom'
                        ? `Nhận tại ${selectedShowroom || 'Showroom VPhone'}`
                        : customerAddress}
                    </strong>
                  </p>
                  <p>
                    Thanh toán: <strong className="text-[#1A1A18]">{paymentMethod}</strong>
                  </p>
                  {note.trim() && (
                    <p>
                      Ghi chú: <strong className="text-[#1A1A18]">{note.trim()}</strong>
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18] pb-2 border-b border-[#E5E2DC]">
                  Sản phẩm đặt mua ({cartTotals.itemCount})
                </h3>
                <div className="space-y-2">
                  {cart.map((item) => (
                    <div key={item.key} className="flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1A1A18] truncate">
                          {item.quantity}× {item.name}
                        </p>
                        <p className="text-[11px] text-[#666560]">
                          {[item.storage, item.colorName].filter(Boolean).join(' · ') || 'Phiên bản tiêu chuẩn'}
                        </p>
                      </div>
                      <span className="font-semibold text-[#1A1A18] tabular-nums shrink-0">
                        {formatVND(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Drawer Footer */}
        {cart.length > 0 && (step === 'cart' || step === 'checkout' || step === 'review') && (
          <div className="p-6 bg-white border-t border-[#E5E2DC] space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#666560]">
                <span>Tạm tính</span>
                <span className="tabular-nums">{formatVND(cartTotals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#666560]">
                <span>{shippingMethod}</span>
                <span className="tabular-nums">
                  {effectiveShippingFee === 0 ? 'Miễn phí' : formatVND(effectiveShippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E2DC] text-sm font-bold text-[#1A1A18]">
                <span>Tổng cộng</span>
                <span className="text-base text-[#9E1B1E] tabular-nums">
                  {formatVND(effectiveTotal)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <div className="space-y-2">
                {!customer && (
                  <p className="text-[11px] text-[#666560] text-center">
                    Yêu cầu đăng nhập tài khoản khách hàng trước khi chuyển sang đặt hàng.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!customer) {
                      pendingCheckoutRef.current = true;
                      openAuthModal('login');
                      return;
                    }
                    setStep('checkout');
                  }}
                  className="w-full py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors inline-flex items-center justify-center gap-2"
                >
                  {!customer && <LogIn className="w-3.5 h-3.5" />}
                  <span>{customer ? 'Tiến hành đặt hàng' : 'Đăng nhập để đặt hàng'}</span>
                </button>
              </div>
            ) : step === 'checkout' ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setStep('cart')}
                  className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider border border-[#E5E2DC] bg-white text-[#1A1A18] hover:border-[#1A1A18] rounded-sm cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  form="vphone-checkout-form"
                  disabled={isSubmitting}
                  className="flex-1 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <span>Kiểm tra đơn hàng</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setStep('checkout')}
                  className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider border border-[#E5E2DC] bg-white text-[#1A1A18] hover:border-[#1A1A18] rounded-sm cursor-pointer"
                >
                  Chỉnh sửa
                </button>
                <button
                  type="button"
                  onClick={handleSubmitOrder}
                  disabled={isSubmitting}
                  className="flex-1 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? 'Đang xử lý...'
                      : paymentMethod === 'Chuyển khoản'
                      ? 'Xác nhận & Lấy mã QR'
                      : 'Xác nhận đặt hàng'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
