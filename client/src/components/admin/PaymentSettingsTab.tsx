import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FlaskConical,
  KeyRound,
  Landmark,
  QrCode,
  RefreshCw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminPaymentConfig,
  apiGetAdminPaymentConfig,
  apiGetOrders,
  apiSaveAdminPaymentConfig,
  apiSimulatePayment,
  PaymentWebhookLog,
} from '../../api';
import type { Order } from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';

const BANK_OPTIONS = [
  { id: 'ACB', name: 'Ngân hàng TMCP Á Châu (ACB)' },
  { id: 'MB', name: 'Ngân hàng TMCP Quân Đội (MB Bank)' },
  { id: 'ICB', name: 'Ngân hàng TMCP Công Thương (VietinBank)' },
  { id: 'VCB', name: 'Ngân hàng TMCP Ngoại Thương (Vietcombank)' },
  { id: 'TCB', name: 'Ngân hàng TMCP Kỹ Thương (Techcombank)' },
  { id: 'VPB', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)' },
];

export function PaymentSettingsTab() {
  const [cfg, setCfg] = useState<AdminPaymentConfig>({
    bankId: 'ACB',
    bankName: 'Ngân hàng TMCP Á Châu (ACB)',
    accountNumber: '',
    accountName: 'CONG TY VPHONE BOUTIQUE',
    provider: 'sepay',
    transferPrefix: 'VPHONE',
    webhookSecret: '',
    payosChecksumKey: '',
    webhookPath: '/api/payments/webhook',
    webhookSecretConfigured: false,
    isAccountConfigured: false,
  });
  const [logs, setLogs] = useState<PaymentWebhookLog[]>([]);
  const [unpaidOrders, setUnpaidOrders] = useState<Order[]>([]);
  const [selectedTestOrderCode, setSelectedTestOrderCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<string | null>(null);
  const [publicDomain, setPublicDomain] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      !window.location.hostname.includes('localhost') &&
      !window.location.hostname.startsWith('127.')
    ) {
      return window.location.origin;
    }
    return 'http://vphone.blueflare.site';
  });

  const fetchPaymentData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [cfgRes, ordRes] = await Promise.all([
        apiGetAdminPaymentConfig(),
        apiGetOrders({ sortBy: 'createdAt', sortDir: 'desc' }),
      ]);
      if (cfgRes.success && cfgRes.data) {
        setCfg(cfgRes.data);
      }
      if (cfgRes.logs) {
        setLogs(cfgRes.logs);
      }
      if (ordRes.success && ordRes.data) {
        const unpaid = ordRes.data.filter(
          (o) => o.paymentStatus !== 'PAID' && o.status !== 'Đã hủy'
        );
        setUnpaidOrders(unpaid);
        if (unpaid.length > 0 && !selectedTestOrderCode) {
          setSelectedTestOrderCode(unpaid[0].orderCode);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedTestOrderCode]);

  useEffect(() => {
    fetchPaymentData();
  }, [fetchPaymentData]);

  const handleSavePaymentConfig = async () => {
    setIsSaving(true);
    try {
      const res = await apiSaveAdminPaymentConfig(cfg);
      if (res.success && res.data) {
        setCfg(res.data);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSimulateCallback = async () => {
    const target = unpaidOrders.find((o) => o.orderCode === selectedTestOrderCode);
    if (!target) return;
    setSimulating(true);
    setSimResult(null);
    try {
      const res = await apiSimulatePayment(target.orderCode, target.totalAmount);
      if (res.success && res.matched) {
        setSimResult(
          `Đã nhận callback giả lập cho đơn ${target.orderCode} (${formatVND(
            target.totalAmount
          )}) → Trạng thái chuyển sang Đã thanh toán!`
        );
        await fetchPaymentData();
      } else {
        setSimResult(res.error || 'Không khớp đơn hàng để xác nhận.');
      }
    } finally {
      setSimulating(false);
    }
  };

  const cleanDomain = publicDomain.trim().replace(/\/+$/, '');
  const fullWebhookUrl = cleanDomain
    ? `${cleanDomain}/api/payments/webhook`
    : '/api/payments/webhook';

  const previewMemo = `${(cfg.transferPrefix || 'VPHONE').toUpperCase()} VP2628`;
  const previewQrUrl = cfg.accountNumber.trim()
    ? `https://img.vietqr.io/image/${cfg.bankId}-${cfg.accountNumber.trim()}-compact2.png?amount=50000&addInfo=${encodeURIComponent(
        previewMemo
      )}&accountName=${encodeURIComponent(cfg.accountName || '')}`
    : '';

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="bg-[#1A1A18] text-white px-4 py-3 text-xs font-semibold rounded-sm flex items-center gap-2">
          <Check className="w-4 h-4 text-[#9E1B1E]" />
          <span>Đã lưu cấu hình Thanh toán Online ({cfg.bankId}) & Webhook Callback!</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 cols: Bank & Webhook Configuration */}
        <div className="xl:col-span-8 space-y-6">
          {/* Card 1: Bank Account Config */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#9E1B1E]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                  Tài khoản Ngân hàng Nhận tiền & VietQR Động (Mặc định ACB)
                </h2>
              </div>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 rounded-sm">
                Auto Callback Ready
              </span>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Ngân hàng nhận chuyển khoản
                  </label>
                  <select
                    value={cfg.bankId}
                    onChange={(e) => {
                      const picked = BANK_OPTIONS.find((b) => b.id === e.target.value);
                      setCfg({
                        ...cfg,
                        bankId: e.target.value,
                        bankName: picked ? picked.name : e.target.value,
                      });
                    }}
                    className="w-full h-10 px-3 text-sm font-semibold bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  >
                    {BANK_OPTIONS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} — {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Cổng đọc Biến động & Callback
                  </label>
                  <select
                    value={cfg.provider || 'sepay'}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        provider: e.target.value as AdminPaymentConfig['provider'],
                      })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  >
                    <option value="sepay">SePay (Khuyên dùng cho ACB / MB Bank)</option>
                    <option value="casso">Casso Open Banking (Webhook V1/V2)</option>
                    <option value="payos">payOS (ACB / MB Open API + Checksum)</option>
                    <option value="generic">Webhook JSON Tùy chỉnh</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Số tài khoản {cfg.bankId} *
                  </label>
                  <input
                    type="text"
                    value={cfg.accountNumber}
                    onChange={(e) =>
                      setCfg({ ...cfg, accountNumber: e.target.value.trim() })
                    }
                    placeholder="VD: 12345678"
                    className="w-full h-10 px-3 text-sm font-bold border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Tên chủ tài khoản (Không dấu)
                  </label>
                  <input
                    type="text"
                    value={cfg.accountName}
                    onChange={(e) =>
                      setCfg({ ...cfg, accountName: e.target.value.toUpperCase() })
                    }
                    placeholder="VD: DO VAN THAI"
                    className="w-full h-10 px-3 text-sm font-semibold border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Tiền tố nội dung CK
                  </label>
                  <input
                    type="text"
                    value={cfg.transferPrefix || 'VPHONE'}
                    onChange={(e) =>
                      setCfg({
                        ...cfg,
                        transferPrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                      })
                    }
                    placeholder="VPHONE"
                    className="w-full h-10 px-3 text-sm font-bold text-[#9E1B1E] border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Security Keys */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E5E2DC]">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1">
                    <KeyRound className="w-3.5 h-3.5 text-[#9E1B1E]" />
                    <span>Webhook Secret / API Key (SePay / Casso)</span>
                  </label>
                  <input
                    type="text"
                    value={cfg.webhookSecret}
                    onChange={(e) =>
                      setCfg({ ...cfg, webhookSecret: e.target.value })
                    }
                    placeholder="Dán API Key / Secure Token từ SePay hoặc Casso..."
                    className="w-full h-10 px-3 text-xs font-mono border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1F7A53]" />
                    <span>payOS Checksum Key (Nếu dùng payOS)</span>
                  </label>
                  <input
                    type="text"
                    value={cfg.payosChecksumKey}
                    onChange={(e) =>
                      setCfg({ ...cfg, payosChecksumKey: e.target.value })
                    }
                    placeholder="Checksum Key HMAC-SHA256 của kênh thanh toán payOS..."
                    className="w-full h-10 px-3 text-xs font-mono border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              {/* Webhook Endpoint Box + Step-by-step ACB Guide */}
              <div className="bg-[#F9F8F6] border border-[#E5E2DC] p-4 rounded-sm space-y-3 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#666560] mb-1">
                      Domain Production của bạn (Nginx trỏ port 8896)
                    </label>
                    <input
                      type="text"
                      value={publicDomain}
                      onChange={(e) => setPublicDomain(e.target.value)}
                      placeholder="https://ten-mien-cua-ban.vn"
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-7">
                    <span className="block text-[11px] font-bold text-[#1A1A18] uppercase tracking-wider mb-1">
                      Webhook Callback URL (Dán vào SePay / Casso / payOS):
                    </span>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 truncate px-2.5 h-9 leading-9 bg-white border border-[#E5E2DC] rounded-sm font-mono text-[11px] text-[#9E1B1E]">
                        {fullWebhookUrl}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(fullWebhookUrl);
                          setCopiedWebhook(true);
                          setTimeout(() => setCopiedWebhook(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 h-9 px-3 bg-white border border-[#E5E2DC] hover:border-[#1A1A18] rounded-sm font-semibold cursor-pointer shrink-0"
                      >
                        {copiedWebhook ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-[#666560] leading-relaxed space-y-1">
                  <p>
                    <strong className="text-[#1A1A18]">Hướng dẫn kết nối ACB thật:</strong>
                  </p>
                  <p>
                    1. Đăng nhập <strong>SePay.vn</strong> (hoặc <strong>Casso.vn</strong> / <strong>payOS.vn</strong>) → Liên kết tài khoản ngân hàng <strong>ACB</strong> của bạn.
                  </p>
                  <p>
                    2. Tạo Webhook mới trỏ về <code className="text-[#1A1A18] font-semibold">/api/payments/webhook</code> (khi deploy public domain/ngrok), chọn kiểu chứng thực <strong>API Key</strong> (SePay: header <code>Authorization: Apikey &lt;Secret&gt;</code>) hoặc <strong>Secure Token</strong> (Casso: header <code>secure-token</code>) rồi dán khóa vào ô <em>Webhook Secret</em> phía trên.
                  </p>
                  <p>
                    3. Khi khách quét QR ACB chuyển khoản với nội dung chứa mã đơn (VD: <code>VPHONE VP2628</code>), hệ thống tự động đối khớp số tiền và chuyển đơn hàng sang <strong>Đã thanh toán (PAID)</strong> sau ~3 giây.
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={isSaving || isLoading}
                  onClick={handleSavePaymentConfig}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Đang lưu...' : 'Lưu cấu hình ACB & Webhook'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Simulator & Webhook Logs */}
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#9E1B1E]" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                  Test Giả lập Callback ACB & Lịch sử Webhook
                </h2>
              </div>
              <button
                type="button"
                onClick={fetchPaymentData}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Tải lại log</span>
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Simulator controls */}
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 bg-[#F9F8F6] border border-[#E5E2DC] p-4 rounded-sm">
                <div className="flex-1">
                  <label className="block text-[11px] font-semibold uppercase text-[#666560] mb-1">
                    Chọn đơn hàng chưa thanh toán để test bắn Callback ACB
                  </label>
                  <select
                    value={selectedTestOrderCode}
                    onChange={(e) => setSelectedTestOrderCode(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm"
                  >
                    {unpaidOrders.length === 0 ? (
                      <option value="">Hiện không có đơn nào đang chờ thanh toán</option>
                    ) : (
                      unpaidOrders.map((o) => (
                        <option key={o.id} value={o.orderCode}>
                          {o.orderCode} · {o.customerName} · {formatVND(o.totalAmount)} ({o.status})
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={!selectedTestOrderCode || simulating}
                  onClick={handleSimulateCallback}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-[#1A1A18] hover:bg-[#9E1B1E] text-white text-xs font-semibold rounded-sm cursor-pointer disabled:opacity-45 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{simulating ? 'Đang gửi...' : 'Giả lập ACB Báo Có'}</span>
                </button>
              </div>

              {simResult && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-sm">
                  {simResult}
                </div>
              )}

              {/* Webhook History Table */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#666560]">
                  15 sự kiện Webhook Callback gần nhất
                </h3>
                {logs.length === 0 ? (
                  <p className="text-xs text-[#666560] py-4 text-center border border-dashed border-[#E5E2DC] rounded-sm">
                    Chưa có sự kiện callback nào được ghi nhận. Bạn có thể bấm nút Giả lập ACB Báo Có ở trên để kiểm tra.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-[#E5E2DC] rounded-sm">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#F9F8F6] border-b border-[#E5E2DC] text-[10px] uppercase text-[#666560]">
                          <th className="py-2 px-3">Trạng thái</th>
                          <th className="py-2 px-3">Mã đơn</th>
                          <th className="py-2 px-3">Chi tiết giao dịch</th>
                          <th className="py-2 px-3">Thời gian</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E2DC]">
                        {logs.map((l) => (
                          <tr key={l.id}>
                            <td className="py-2 px-3">
                              <span
                                className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                                  l.action === 'PAID'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : l.action === 'UNAUTHORIZED'
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {l.action}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-bold text-[#1A1A18] tabular-nums">
                              {l.targetId}
                            </td>
                            <td className="py-2 px-3 text-[#666560]">{l.details}</td>
                            <td className="py-2 px-3 text-[#666560] tabular-nums whitespace-nowrap">
                              {new Date(l.createdAt).toLocaleString('vi-VN')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 cols: Live VietQR ACB Preview */}
        <div className="xl:col-span-4">
          <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden sticky top-4">
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#9E1B1E]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                Xem trước Mã VietQR ({cfg.bankId})
              </h3>
            </div>

            <div className="p-5 space-y-4">
              {previewQrUrl ? (
                <div className="bg-[#F9F8F6] border border-[#E5E2DC] p-4 rounded-sm flex flex-col items-center">
                  <div className="w-56 h-56 bg-white p-2 border border-[#E5E2DC] rounded-sm flex items-center justify-center">
                    <img
                      src={previewQrUrl}
                      alt={`QR ${cfg.bankId}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-[11px] text-[#666560] text-center mt-3">
                    Mã QR mẫu <strong>50.000đ</strong> · Mở app <strong>{cfg.bankId}</strong> quét thử để kiểm tra đúng tên chủ tài khoản trước khi bật bán thật.
                  </p>
                </div>
              ) : (
                <div className="bg-[#F9F8F6] border border-dashed border-[#E5E2DC] p-8 rounded-sm text-center space-y-2">
                  <CreditCard className="w-8 h-8 text-[#9E1B1E] mx-auto opacity-60" />
                  <p className="text-xs font-semibold text-[#1A1A18]">
                    Chưa nhập Số tài khoản {cfg.bankId}
                  </p>
                  <p className="text-[11px] text-[#666560]">
                    Hãy nhập Số tài khoản ACB ở cột bên trái để hệ thống sinh mã VietQR động ngay lập tức.
                  </p>
                </div>
              )}

              <div className="border border-[#E5E2DC] rounded-sm divide-y divide-[#E5E2DC] text-xs">
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <span className="text-[#666560]">Ngân hàng</span>
                  <strong className="text-[#1A1A18] text-right">{cfg.bankId}</strong>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <span className="text-[#666560]">Số tài khoản</span>
                  <strong className="text-[#9E1B1E] tabular-nums">
                    {cfg.accountNumber || 'Chưa cấu hình'}
                  </strong>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2">
                  <span className="text-[#666560]">Chủ TK</span>
                  <strong className="text-[#1A1A18] text-right">
                    {cfg.accountName || '—'}
                  </strong>
                </div>
                <div className="px-3.5 py-2.5 flex justify-between gap-2 bg-[#F9F8F6]">
                  <span className="text-[#666560]">Nội dung mẫu</span>
                  <strong className="text-[#9E1B1E] font-mono">{previewMemo}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

