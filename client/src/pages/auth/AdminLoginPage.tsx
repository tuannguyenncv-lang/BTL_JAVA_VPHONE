import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { Lock, User, AlertCircle, ArrowLeft, Eye, EyeOff, ShieldCheck, CheckCircle2, Phone, Mail, MapPin, KeyRound } from 'lucide-react';
import { apiCustomerForgotRequest, apiCustomerForgotReset, apiLogin } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { SmartImage } from '../../components/SmartImage';

type AuthMode = 'login' | 'register' | 'forgot';

export const AdminLoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(
    initialMode === 'register' || initialMode === 'forgot' ? initialMode : 'login',
  );

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register state
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Forgot password state
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPass, setForgotNewPass] = useState('');
  const [issuedCodeHint, setIssuedCodeHint] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const { login: customerLogin, register: customerRegister } = useCustomerAuth();

  useEffect(() => {
    const m = searchParams.get('mode');
    if (m === 'register' || m === 'forgot' || m === 'login') {
      setMode(m);
      setErrorMessage(null);
    }
  }, [searchParams]);

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin/dashboard';

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (next === 'forgot') {
      setForgotStep(1);
      setIssuedCodeHint(null);
      setForgotCode('');
      setForgotNewPass('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setErrorMessage('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
      return;
    }

    setIsLoading(true);
    const res = await apiLogin(cleanUser, password);
    if (res.success && res.user) {
      setIsLoading(false);
      setUser(res.user);
      navigate(from, { replace: true });
      return;
    }

    const custRes = await customerLogin(cleanUser, password);
    setIsLoading(false);
    if (custRes.success) {
      navigate('/', { replace: true });
      return;
    }

    setErrorMessage(custRes.error || res.error || 'Tài khoản hoặc mật khẩu không chính xác.');
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);
    const res = await customerRegister({
      fullName: regFullName,
      phone: regPhone,
      email: regEmail,
      address: regAddress,
      password: regPassword,
    });
    setIsLoading(false);
    if (res.success) {
      navigate('/', { replace: true });
      return;
    }
    setErrorMessage(res.error || 'Đăng ký tài khoản thất bại.');
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    if (forgotStep === 1) {
      const res = await apiCustomerForgotRequest(forgotIdentifier);
      setIsLoading(false);
      if (!res.success || !res.data) {
        setErrorMessage(res.error || 'Không tìm thấy tài khoản.');
        return;
      }
      setIssuedCodeHint(`${res.data.message} Mã xác nhận: ${res.data.code}`);
      setForgotStep(2);
      return;
    }

    const res = await apiCustomerForgotReset(forgotIdentifier, forgotCode, forgotNewPass);
    setIsLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Đặt lại mật khẩu thất bại.');
      return;
    }
    setMode('login');
    setUsername(forgotIdentifier.trim());
    setPassword('');
    setSuccessMessage('Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.');
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#F9F8F6] text-[#1A1A18]">
      {/* Left Showcase Panel — Flagship Phone Visual */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-[#1A1A18] border-r border-[#E5E2DC]">
        <SmartImage
          src="/assets/images/product_iphone_titanium_1794800168385.jpg"
          alt="VPhone Flagship Smartphone Showcase"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A18] via-[#1A1A18]/40 to-[#1A1A18]/60" />

        {/* Top Brand Mark */}
        <div className="relative z-10 p-10 flex items-center justify-between">
          <Link
            to="/"
            className="text-xl font-bold tracking-[0.22em] uppercase text-white"
          >
            <span className="text-[#9E1B1E]">V</span>
            <span>PHONE</span>
          </Link>
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/75 border border-white/25 px-3 py-1 rounded-sm">
            Flagship Boutique
          </span>
        </div>

        {/* Bottom Editorial Caption */}
        <div className="relative z-10 p-10 max-w-xl space-y-4">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#E5A9AA]">
            VPhone Administration
          </p>
          <h2 className="text-3xl xl:text-4xl font-bold leading-[1.18] tracking-[-0.02em] text-white text-balance">
            Định Chuẩn Trải Nghiệm Flagship &amp; Quản Trị Toàn Diện
          </h2>
          <p className="text-sm leading-[1.7] text-white/75">
            Quản lý danh mục sản phẩm, thương hiệu, đơn hàng hỏa tốc, lịch hẹn showroom và nội dung tạp chí công nghệ trong một không gian thống nhất.
          </p>
          <div className="pt-2 flex items-center gap-6 text-xs text-white/70 border-t border-white/15">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#9E1B1E]" />
              Bảo mật phiên đăng nhập
            </span>
            <span>Dữ liệu đồng bộ thời gian thực</span>
          </div>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-14 bg-[#F9F8F6]">
        {/* Mobile Header */}
        <div className="flex items-center justify-between lg:justify-end">
          <Link
            to="/"
            className="lg:hidden text-lg font-bold tracking-[0.2em] uppercase text-[#1A1A18]"
          >
            <span className="text-[#9E1B1E]">V</span>
            <span>PHONE</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] uppercase text-[#666560] hover:text-[#9E1B1E] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Về cửa hàng</span>
          </Link>
        </div>

        {/* Form Card */}
        <div className="mx-auto w-full max-w-md my-auto py-8">
          <div className="bg-white border border-[#E5E2DC] rounded-sm p-8 sm:p-10 shadow-sm">
            <div className="mb-6 space-y-2">
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                Cổng Tài Khoản VPhone
              </p>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#1A1A18]">
                {mode === 'login'
                  ? 'Đăng nhập hệ thống'
                  : mode === 'register'
                    ? 'Đăng ký khách hàng'
                    : 'Khôi phục mật khẩu'}
              </h1>
              <p className="text-xs leading-relaxed text-[#666560]">
                {mode === 'login'
                  ? 'Nhập tài khoản quản trị (vào trang quản trị) hoặc SĐT/Email khách hàng (vào cửa hàng).'
                  : mode === 'register'
                    ? 'Tạo tài khoản khách hàng để lưu địa chỉ giao hàng và theo dõi đơn hàng.'
                    : 'Nhập email đã đăng ký để cấp mã xác nhận đặt lại mật khẩu.'}
              </p>
            </div>

            {/* Mode Tabs */}
            <div className="mb-5 grid grid-cols-3 border-b border-[#E5E2DC] text-xs font-semibold">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'border-[#9E1B1E] text-[#9E1B1E]'
                    : 'border-transparent text-[#666560] hover:text-[#1A1A18]'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'border-[#9E1B1E] text-[#9E1B1E]'
                    : 'border-transparent text-[#666560] hover:text-[#1A1A18]'
                }`}
              >
                Đăng ký
              </button>
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                  mode === 'forgot'
                    ? 'border-[#9E1B1E] text-[#9E1B1E]'
                    : 'border-transparent text-[#666560] hover:text-[#1A1A18]'
                }`}
              >
                Quên mật khẩu
              </button>
            </div>

            {successMessage && (
              <div className="mb-5 flex items-start gap-2.5 rounded-sm border border-emerald-500/40 bg-emerald-50 p-3.5 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="mb-5 flex items-start gap-2.5 rounded-sm border border-[#9E1B1E]/30 bg-[#9E1B1E]/5 p-3.5 text-xs text-[#9E1B1E]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="admin-username"
                    className="mb-1.5 block text-xs font-semibold tracking-[0.06em] uppercase text-[#1A1A18]"
                  >
                    Tài khoản / SĐT / Email
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666560]">
                      <User className="h-4 w-4" />
                    </span>
                    <input
                      id="admin-username"
                      type="text"
                      required
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin hoặc SĐT / Email khách hàng"
                      className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-3 pl-10 pr-3.5 text-sm text-[#1A1A18] placeholder-[#9A9891] transition-colors focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold tracking-[0.06em] uppercase text-[#1A1A18]"
                    >
                      Mật khẩu
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[11px] font-semibold text-[#9E1B1E] hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666560]">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-3 pl-10 pr-10 text-sm text-[#1A1A18] placeholder-[#9A9891] transition-colors focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-sm bg-[#9E1B1E] py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-white transition-colors hover:bg-[#7A1215] disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? 'Đang xác thực...' : 'Đăng nhập hệ thống'}
                </button>
              </form>
            ) : mode === 'register' ? (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-[#1A1A18]">
                      Họ và tên *
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Nguyễn Văn An"
                        className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-2.5 pl-9 pr-3 text-sm focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-[#1A1A18]">
                      Số điện thoại *
                    </label>
                    <div className="relative">
                      <Phone className="h-4 w-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="0901234567"
                        className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-2.5 pl-9 pr-3 text-sm focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#1A1A18]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="email@domain.vn"
                      className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-2.5 pl-9 pr-3 text-sm focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#1A1A18]">
                    Địa chỉ giao hàng
                  </label>
                  <div className="relative">
                    <MapPin className="h-4 w-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder="Số nhà, đường, quận/huyện..."
                      className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-2.5 pl-9 pr-3 text-sm focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-[#1A1A18]">
                    Mật khẩu * (tối thiểu 6 ký tự)
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-2.5 pl-9 pr-3 text-sm focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-sm bg-[#9E1B1E] py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-white transition-colors hover:bg-[#7A1215] disabled:opacity-50 cursor-pointer"
                >
                  {isLoading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#1A1A18]">
                    Email đã đăng ký *
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#666560] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      disabled={forgotStep === 2}
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      placeholder="email@domain.vn"
                      className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-3 pl-10 pr-3.5 text-sm disabled:opacity-70 focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {forgotStep === 2 && (
                  <>
                    {issuedCodeHint && (
                      <div className="rounded-sm border border-amber-400/50 bg-amber-50 p-3 text-xs text-amber-900">
                        {issuedCodeHint}
                      </div>
                    )}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase text-[#1A1A18]">
                        Mã xác nhận (6 chữ số) *
                      </label>
                      <div className="relative">
                        <KeyRound className="h-4 w-4 text-[#666560] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={forgotCode}
                          onChange={(e) => setForgotCode(e.target.value)}
                          placeholder="Nhập 6 số xác nhận"
                          className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-2.5 pl-10 pr-3.5 text-sm focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold uppercase text-[#1A1A18]">
                        Mật khẩu mới * (tối thiểu 6 ký tự)
                      </label>
                      <div className="relative">
                        <Lock className="h-4 w-4 text-[#666560] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={forgotNewPass}
                          onChange={(e) => setForgotNewPass(e.target.value)}
                          placeholder="Nhập mật khẩu mới"
                          className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-2.5 pl-10 pr-3.5 text-sm focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="flex gap-2">
                  {forgotStep === 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep(1);
                        setIssuedCodeHint(null);
                      }}
                      className="px-4 py-3 border border-[#E5E2DC] text-xs font-semibold text-[#666560] rounded-sm cursor-pointer"
                    >
                      Quay lại
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 rounded-sm bg-[#9E1B1E] py-3.5 text-xs font-semibold tracking-[0.14em] uppercase text-white transition-colors hover:bg-[#7A1215] disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading
                      ? 'Đang xử lý...'
                      : forgotStep === 1
                        ? 'Lấy mã xác nhận'
                        : 'Đặt lại mật khẩu'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center lg:text-left text-[11px] text-[#666560]">
          © {new Date().getFullYear()} VPhone Flagship Boutique. Hệ thống quản trị nội bộ.
        </div>
      </div>
    </div>
  );
};
