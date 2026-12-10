import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  Save,
  Search,
  User,
  X,
} from 'lucide-react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import {
  apiCancelOrder,
  apiCustomerGetOrders,
  apiGetOrderStatus,
  apiGetPaymentConfig,
  type PaymentBankConfig,
} from '../../api';
import type { Order, OrderStatus } from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';

export function CustomerModals() {
  const {
    customer,
    isAuthModalOpen,
    authTab,
    setAuthTab,
    closeAuthModal,
    isAccountModalOpen,
    accountTab,
    setAccountTab,
    closeAccountModal,
    login,
    register,
    updateProfile,
    logout,
  } = useCustomerAuth();

  return (
    <>
      {isAuthModalOpen && (
        <CustomerAuthModal
          tab={authTab}
          setTab={setAuthTab}
          onClose={closeAuthModal}
          onLogin={login}
          onRegister={register}
        />
      )}
      {isAccountModalOpen && customer && (
        <CustomerAccountModal
          customer={customer}
          tab={accountTab}
          setTab={setAccountTab}
          onClose={closeAccountModal}
          onUpdateProfile={updateProfile}
          onLogout={logout}
        />
      )}
    </>
  );
}

interface AuthModalProps {
  tab: 'login' | 'register';
  setTab: (tab: 'login' | 'register') => void;
  onClose: () => void;
  onLogin: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  onRegister: (payload: {
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
    password: string;
  }) => Promise<{ success: boolean; error?: string }>;
}

function CustomerAuthModal({ tab, setTab, onClose, onLogin, onRegister }: AuthModalProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
  }, [tab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onLogin(identifier, password);
      if (!res.success) setError(res.error || 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onRegister({
        fullName,
        phone,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        password: regPassword,
      });
      if (!res.success) setError(res.error || 'Đăng ký thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tab === 'login' ? 'Đăng nhập khách hàng' : 'Đăng ký tài khoản'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 bg-white border-b border-[#E5E2DC] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#9E1B1E]" />
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#1A1A18]">
              Tài khoản VPhone
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 bg-white border-b border-[#E5E2DC]">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`py-3 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors border-b-2 ${
              tab === 'login'
                ? 'border-[#9E1B1E] text-[#9E1B1E] bg-[#9E1B1E]/5'
                : 'border-transparent text-[#666560] hover:text-[#1A1A18]'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => setTab('register')}
            className={`py-3 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors border-b-2 ${
              tab === 'register'
                ? 'border-[#9E1B1E] text-[#9E1B1E] bg-[#9E1B1E]/5'
                : 'border-transparent text-[#666560] hover:text-[#1A1A18]'
            }`}
          >
            Đăng ký
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-[11px] leading-relaxed text-[#666560] bg-white border border-[#E5E2DC] px-3 py-2 rounded-sm">
            Vui lòng <strong>đăng nhập hoặc đăng ký tài khoản</strong> để tiến hành đặt hàng, lưu thông tin giao hàng cho các lần sau và theo dõi đơn hàng.
          </p>

          {error && (
            <div className="p-3 text-xs text-[#9E1B1E] bg-[#9E1B1E]/5 border border-[#9E1B1E]/30 rounded-sm">
              {error}
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                  Số điện thoại hoặc Email *
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="0900000002 hoặc email@domain.vn"
                  className="w-full h-11 px-3.5 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                  Mật khẩu *
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full h-11 px-3.5 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901234567"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                  Email (tuỳ chọn)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="khachhang@vphone.vn"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                  Địa chỉ giao hàng mặc định (tuỳ chọn)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Số nhà, đường, quận/huyện, tỉnh/thành..."
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                  Mật khẩu * (tối thiểu 6 ký tự)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface AccountModalProps {
  customer: {
    id: string;
    fullName: string;
    phone: string;
    email?: string | null;
    address?: string | null;
  };
  tab: 'orders' | 'profile';
  setTab: (tab: 'orders' | 'profile') => void;
  onClose: () => void;
  onUpdateProfile: (payload: {
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  onLogout: () => Promise<void>;
}

function CustomerAccountModal({
  customer,
  tab,
  setTab,
  onClose,
  onUpdateProfile,
  onLogout,
}: AccountModalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [bankConfig, setBankConfig] = useState<PaymentBankConfig | null>(null);
  const [qrOrderCode, setQrOrderCode] = useState<string | null>(null);
  const [checkingCode, setCheckingCode] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [orderStatusTab, setOrderStatusTab] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');

  const CUSTOMER_ORDER_TABS: Array<{ key: 'all' | OrderStatus; label: string }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'Chờ xác nhận', label: 'Chờ xác nhận' },
    { key: 'Đã xác nhận', label: 'Đã xác nhận' },
    { key: 'Đang giao 2H', label: 'Đang giao 2H' },
    { key: 'Hoàn tất', label: 'Hoàn tất' },
    { key: 'Đã hủy', label: 'Đã hủy' },
  ];

  const orderStatusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    CUSTOMER_ORDER_TABS.forEach((t) => {
      if (t.key !== 'all') counts[t.key] = 0;
    });
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    });
    return counts;
  }, [orders]);

  const filteredCustomerOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((ord) => {
      if (orderStatusTab !== 'all' && ord.status !== orderStatusTab) return false;
      if (!q) return true;
      const itemText = (ord.items || [])
        .map((i) => `${i.name} ${i.storage || ''} ${i.colorName || ''}`)
        .join(' ')
        .toLowerCase();
      return (
        ord.orderCode.toLowerCase().includes(q) ||
        itemText.includes(q) ||
        (ord.customerAddress || '').toLowerCase().includes(q) ||
        (ord.paymentMethod || '').toLowerCase().includes(q) ||
        (ord.note || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderStatusTab, orderSearch]);

  const [fullName, setFullName] = useState(customer.fullName || '');
  const [phone, setPhone] = useState(customer.phone || '');
  const [email, setEmail] = useState(customer.email || '');
  const [address, setAddress] = useState(customer.address || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setFullName(customer.fullName || '');
    setPhone(customer.phone || '');
    setEmail(customer.email || '');
    setAddress(customer.address || '');
  }, [customer]);

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const [ordRes, cfgRes] = await Promise.all([
        apiCustomerGetOrders(),
        apiGetPaymentConfig(),
      ]);
      if (ordRes.success && ordRes.data) setOrders(ordRes.data);
      if (cfgRes.success && cfgRes.data) setBankConfig(cfgRes.data);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (tab === 'orders') {
      loadOrders();
    }
  }, [tab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await onUpdateProfile({
        fullName,
        phone,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
      });
      if (res.success) {
        setProfileMsg({
          type: 'ok',
          text: 'Đã lưu thông tin cá nhân. Các đơn hàng sau sẽ tự động điền thông tin này.',
        });
      } else {
        setProfileMsg({ type: 'err', text: res.error || 'Không thể lưu thông tin.' });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCheckPayment = async (orderCode: string) => {
    setCheckingCode(orderCode);
    try {
      const res = await apiGetOrderStatus(orderCode);
      if (res.success && res.data) {
        setOrders((prev) => prev.map((o) => (o.orderCode === orderCode ? res.data! : o)));
        if (res.data.paymentStatus === 'PAID') {
          setQrOrderCode(null);
        }
      }
    } finally {
      setCheckingCode(null);
    }
  };

  const [cancellingOrder, setCancellingOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [customCancelReason, setCustomCancelReason] = useState('');
  const [cancelStep, setCancelStep] = useState<'reason' | 'confirm'>('reason');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const CANCEL_REASONS = [
    'Đổi ý, không muốn mua nữa',
    'Muốn thay đổi sản phẩm / biến thể (dung lượng, màu sắc)',
    'Đặt nhầm địa chỉ hoặc số điện thoại nhận hàng',
    'Thời gian giao hàng dự kiến quá lâu',
    'Tìm được mức giá tốt hơn',
    'Lý do khác',
  ];

  const openCancelModal = (ord: Order) => {
    setCancellingOrder(ord);
    setCancelReason('');
    setCustomCancelReason('');
    setCancelStep('reason');
    setCancelError(null);
  };

  const resolvedCancelReason =
    cancelReason === 'Lý do khác' ? customCancelReason.trim() : cancelReason.trim();

  const handleProceedCancelConfirm = () => {
    if (!resolvedCancelReason) {
      setCancelError('Vui lòng chọn hoặc nhập lý do hủy đơn hàng.');
      return;
    }
    setCancelError(null);
    setCancelStep('confirm');
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancellingOrder) return;
    setCancelSubmitting(true);
    setCancelError(null);
    try {
      const res = await apiCancelOrder(cancellingOrder.id, resolvedCancelReason);
      if (!res.success || !res.data) {
        setCancelError(res.error || 'Không thể hủy đơn hàng.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === cancellingOrder.id ? res.data! : o)));
      setCancellingOrder(null);
    } finally {
      setCancelSubmitting(false);
    }
  };

  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] overscroll-contain"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quản lý tài khoản khách hàng"
        onClick={(e) => e.stopPropagation()}
        className="w-[95vw] max-w-5xl h-[90vh] bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E5E2DC] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#9E1B1E]/10 text-[#9E1B1E] flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#1A1A18] truncate">{customer.fullName}</h2>
              <p className="text-xs text-[#666560] tabular-nums">{customer.phone}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E5E2DC] text-[#666560] hover:border-[#9E1B1E] hover:text-[#9E1B1E] rounded-sm cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng xuất</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-1.5 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 bg-white border-b border-[#E5E2DC]">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`py-3 px-4 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer border-b-2 transition-colors ${
              tab === 'orders'
                ? 'border-[#9E1B1E] text-[#9E1B1E] bg-[#9E1B1E]/5'
                : 'border-transparent text-[#666560] hover:text-[#1A1A18]'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Đơn hàng của tôi</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`py-3 px-4 text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer border-b-2 transition-colors ${
              tab === 'profile'
                ? 'border-[#9E1B1E] text-[#9E1B1E] bg-[#9E1B1E]/5'
                : 'border-transparent text-[#666560] hover:text-[#1A1A18]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Thông tin cá nhân</span>
          </button>
        </div>

        {/* Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain p-6"
        >
          {tab === 'orders' ? (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-[#666560]">
                  Hiển thị các đơn hàng đã đặt theo tài khoản hoặc số điện thoại{' '}
                  <strong className="text-[#1A1A18]">{customer.phone}</strong>
                </p>
                <button
                  type="button"
                  onClick={loadOrders}
                  disabled={loadingOrders}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] rounded-sm cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
              </div>

              {/* Search & Status Tabs */}
              <div className="bg-white border border-[#E5E2DC] rounded-sm p-3.5 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Tìm kiếm theo mã đơn hàng, tên sản phẩm, địa chỉ..."
                    className="w-full h-10 pl-9 pr-8 text-sm bg-[#F9F8F6] border border-[#E5E2DC] focus:border-[#9E1B1E] focus:bg-white focus:outline-none rounded-sm"
                  />
                  {orderSearch && (
                    <button
                      type="button"
                      onClick={() => setOrderSearch('')}
                      aria-label="Xóa tìm kiếm"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {CUSTOMER_ORDER_TABS.map((t) => {
                    const active = orderStatusTab === t.key;
                    const count = orderStatusCounts[t.key] ?? 0;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setOrderStatusTab(t.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                            : 'bg-[#F9F8F6] text-[#1A1A18] border-[#E5E2DC] hover:bg-[#F2EFE9]'
                        }`}
                      >
                        <span>{t.label}</span>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] rounded-full tabular-nums ${
                            active ? 'bg-white/20 text-white' : 'bg-[#E5E2DC]/80 text-[#666560]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {loadingOrders ? (
                <div className="py-12 text-center text-sm text-[#666560]">
                  Đang tải danh sách đơn hàng...
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white border border-[#E5E2DC] rounded-sm p-10 text-center space-y-2">
                  <Package className="w-8 h-8 text-[#666560]/50 mx-auto" />
                  <p className="text-sm font-semibold text-[#1A1A18]">Bạn chưa có đơn hàng nào</p>
                  <p className="text-xs text-[#666560]">
                    Hãy chọn sản phẩm yêu thích và đặt hàng, toàn bộ lịch sử đơn sẽ hiển thị tại đây.
                  </p>
                </div>
              ) : filteredCustomerOrders.length === 0 ? (
                <div className="bg-white border border-[#E5E2DC] rounded-sm p-10 text-center space-y-2">
                  <Package className="w-8 h-8 text-[#666560]/50 mx-auto" />
                  <p className="text-sm font-semibold text-[#1A1A18]">Không tìm thấy đơn hàng phù hợp</p>
                  <p className="text-xs text-[#666560]">
                    Thử đổi từ khóa tìm kiếm hoặc chọn tab trạng thái khác.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredCustomerOrders.map((ord) => {
                    const isUnpaidTransfer =
                      ord.paymentMethod === 'Chuyển khoản' &&
                      ord.paymentStatus !== 'PAID' &&
                      ord.status !== 'Đã hủy';
                    const showQr = qrOrderCode === ord.orderCode && isUnpaidTransfer;
                    const memoPrefix = (bankConfig?.transferPrefix || 'VPHONE').trim().toUpperCase();
                    const memo = `${memoPrefix} ${ord.orderCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}`;
                    const qrUrl =
                      bankConfig?.accountNumber && showQr
                        ? `https://img.vietqr.io/image/${bankConfig.bankId}-${bankConfig.accountNumber}-compact2.png?amount=${Math.round(
                            ord.totalAmount,
                          )}&addInfo=${encodeURIComponent(memo)}&accountName=${encodeURIComponent(
                            bankConfig.accountName || '',
                          )}`
                        : '';

                    return (
                      <div
                        key={ord.id}
                        className="bg-white border border-[#E5E2DC] rounded-sm p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E5E2DC]">
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-bold text-[#9E1B1E] tracking-wider">
                              #{ord.orderCode}
                            </span>
                            <span className="text-[11px] text-[#666560] tabular-nums">
                              {new Date(ord.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#F2EFE9] text-[#1A1A18] rounded-sm">
                              {ord.status}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[11px] font-semibold rounded-sm border ${
                                ord.paymentStatus === 'PAID'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {ord.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {(ord.items || []).map((item, idx) => (
                            <div key={`${item.key}-${idx}`} className="flex justify-between text-xs">
                              <span className="text-[#1A1A18]">
                                {item.quantity}× {item.name}
                                {item.storage ? ` (${item.storage})` : ''}
                                {item.colorName ? ` · ${item.colorName}` : ''}
                              </span>
                              <span className="font-semibold tabular-nums">
                                {formatVND(item.unitPrice * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2.5 border-t border-[#E5E2DC]/70 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="text-[#666560] space-y-0.5">
                            <p>
                              <strong className="text-[#1A1A18]">{ord.paymentMethod}</strong> ·{' '}
                              {ord.shippingMethod || 'Giao hỏa tốc 2H'}
                            </p>
                            <p className="line-clamp-1">{ord.customerAddress}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            {isUnpaidTransfer && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQrOrderCode(showQr ? null : ord.orderCode)
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#9E1B1E] text-white hover:bg-[#7A1215] rounded-sm cursor-pointer"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                <span>{showQr ? 'Ẩn mã QR' : 'Quét QR thanh toán'}</span>
                              </button>
                            )}
                            {ord.status !== 'Hoàn tất' && ord.status !== 'Đã hủy' && (
                              <button
                                type="button"
                                onClick={() => openCancelModal(ord)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-red-300 text-red-700 hover:bg-red-50 rounded-sm cursor-pointer transition-colors"
                              >
                                Hủy đơn hàng
                              </button>
                            )}
                            <span className="text-sm font-bold text-[#9E1B1E] tabular-nums">
                              {formatVND(ord.totalAmount)}
                            </span>
                          </div>
                        </div>

                        {showQr && bankConfig && (
                          <div className="mt-3 p-4 bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                            <div className="sm:col-span-5 flex justify-center">
                              {qrUrl ? (
                                <img
                                  src={qrUrl}
                                  alt={`VietQR ${ord.orderCode}`}
                                  className="w-44 h-44 object-contain bg-white p-1.5 border border-[#E5E2DC] rounded-sm"
                                />
                              ) : (
                                <p className="text-xs text-amber-800">
                                  Chưa cấu hình số tài khoản ngân hàng.
                                </p>
                              )}
                            </div>
                            <div className="sm:col-span-7 space-y-2 text-xs">
                              <p className="font-bold text-[#1A1A18]">
                                {bankConfig.bankName} ({bankConfig.bankId})
                              </p>
                              <p>
                                STK:{' '}
                                <button
                                  type="button"
                                  onClick={() => copyText(`stk-${ord.id}`, bankConfig.accountNumber)}
                                  className="inline-flex items-center gap-1 font-bold text-[#1A1A18] hover:text-[#9E1B1E] cursor-pointer"
                                >
                                  <span>{bankConfig.accountNumber}</span>
                                  {copiedKey === `stk-${ord.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </p>
                              <p>
                                Chủ TK: <strong>{bankConfig.accountName}</strong>
                              </p>
                              <p>
                                Nội dung CK:{' '}
                                <button
                                  type="button"
                                  onClick={() => copyText(`memo-${ord.id}`, memo)}
                                  className="inline-flex items-center gap-1 font-bold text-[#9E1B1E] cursor-pointer"
                                >
                                  <span>{memo}</span>
                                  {copiedKey === `memo-${ord.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </p>
                              <button
                                type="button"
                                disabled={checkingCode === ord.orderCode}
                                onClick={() => handleCheckPayment(ord.orderCode)}
                                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#9E1B1E] text-[#9E1B1E] hover:bg-[#9E1B1E] hover:text-white rounded-sm cursor-pointer"
                              >
                                <RefreshCw
                                  className={`w-3 h-3 ${
                                    checkingCode === ord.orderCode ? 'animate-spin' : ''
                                  }`}
                                />
                                <span>Kiểm tra thanh toán</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="bg-white border border-[#E5E2DC] rounded-sm p-6 space-y-4">
              <div className="space-y-1 border-b border-[#E5E2DC] pb-3">
                <h3 className="text-sm font-bold text-[#1A1A18]">
                  Thông tin cá nhân &amp; Địa chỉ mặc định
                </h3>
                <p className="text-xs text-[#666560]">
                  Thông tin này sẽ tự động điền vào biểu mẫu đặt hàng ở các lần mua tiếp theo để bạn không phải nhập lại.
                </p>
              </div>

              {profileMsg && (
                <div
                  className={`p-3 text-xs rounded-sm border flex items-center gap-2 ${
                    profileMsg.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-[#9E1B1E]/5 border-[#9E1B1E]/30 text-[#9E1B1E]'
                  }`}
                >
                  {profileMsg.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  <span>{profileMsg.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm bg-[#F9F8F6] border border-[#E5E2DC] focus:border-[#9E1B1E] focus:bg-white focus:outline-none rounded-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Số điện thoại *
                    </span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm bg-[#F9F8F6] border border-[#E5E2DC] focus:border-[#9E1B1E] focus:bg-white focus:outline-none rounded-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="khachhang@vphone.vn"
                  className="w-full h-11 px-3.5 text-sm bg-[#F9F8F6] border border-[#E5E2DC] focus:border-[#9E1B1E] focus:bg-white focus:outline-none rounded-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Địa chỉ giao hàng mặc định
                  </span>
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành..."
                  className="w-full p-3.5 text-sm bg-[#F9F8F6] border border-[#E5E2DC] focus:border-[#9E1B1E] focus:bg-white focus:outline-none rounded-sm"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer disabled:opacity-50"
                >
                  {savingProfile ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{savingProfile ? 'Đang lưu...' : 'Lưu thông tin'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {cancellingOrder && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          onClick={() => !cancelSubmitting && setCancellingOrder(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#E5E2DC] rounded-sm shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#F2EFE9] border-b border-[#E5E2DC] flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#9E1B1E]" />
                <span>
                  {cancelStep === 'reason'
                    ? `Hủy đơn hàng #${cancellingOrder.orderCode}`
                    : `Xác nhận hủy đơn #${cancellingOrder.orderCode}`}
                </span>
              </h4>
              <button
                type="button"
                disabled={cancelSubmitting}
                onClick={() => setCancellingOrder(null)}
                className="p-1 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cancelStep === 'reason' ? (
              <div className="p-5 space-y-4">
                <p className="text-xs text-[#666560]">
                  Vui lòng chọn lý do bạn muốn hủy đơn hàng{' '}
                  <strong className="text-[#1A1A18]">#{cancellingOrder.orderCode}</strong>:
                </p>
                <div className="space-y-2">
                  {CANCEL_REASONS.map((r) => (
                    <label
                      key={r}
                      className={`flex items-start gap-2.5 p-2.5 text-xs border rounded-sm cursor-pointer transition-colors ${
                        cancelReason === r
                          ? 'border-[#9E1B1E] bg-[#9E1B1E]/5 text-[#1A1A18] font-medium'
                          : 'border-[#E5E2DC] hover:bg-[#F9F8F6] text-[#1A1A18]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancelReason"
                        value={r}
                        checked={cancelReason === r}
                        onChange={() => {
                          setCancelReason(r);
                          setCancelError(null);
                        }}
                        className="mt-0.5 accent-[#9E1B1E]"
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>

                {cancelReason === 'Lý do khác' && (
                  <textarea
                    rows={2}
                    value={customCancelReason}
                    onChange={(e) => {
                      setCustomCancelReason(e.target.value);
                      setCancelError(null);
                    }}
                    placeholder="Nhập lý do hủy đơn hàng của bạn..."
                    className="w-full p-2.5 text-xs bg-[#F9F8F6] border border-[#E5E2DC] focus:border-[#9E1B1E] focus:bg-white focus:outline-none rounded-sm"
                  />
                )}

                {cancelError && (
                  <p className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm">
                    {cancelError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCancellingOrder(null)}
                    className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] rounded-sm hover:bg-[#F2EFE9] cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedCancelConfirm}
                    className="px-4 py-2 text-xs font-semibold bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer"
                  >
                    Hủy đơn hàng
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-sm space-y-1.5 text-xs text-amber-900">
                  <p className="font-bold">Xác nhận lại lần cuối</p>
                  <p>
                    Bạn có chắc chắn muốn hủy đơn hàng{' '}
                    <strong>#{cancellingOrder.orderCode}</strong>? Thao tác này không thể hoàn tác.
                  </p>
                  <p>
                    Lý do đã chọn: <strong>{resolvedCancelReason}</strong>
                  </p>
                </div>

                {cancelError && (
                  <p className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm">
                    {cancelError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={cancelSubmitting}
                    onClick={() => setCancelStep('reason')}
                    className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] rounded-sm hover:bg-[#F2EFE9] cursor-pointer disabled:opacity-50"
                  >
                    Quay lại
                  </button>
                  <button
                    type="button"
                    disabled={cancelSubmitting}
                    onClick={handleConfirmCancelOrder}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-sm cursor-pointer disabled:opacity-50"
                  >
                    {cancelSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Xác nhận hủy đơn</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

