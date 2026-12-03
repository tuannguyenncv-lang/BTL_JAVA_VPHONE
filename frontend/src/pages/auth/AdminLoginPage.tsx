import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Lock, User, AlertCircle, ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { apiLogin } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { SmartImage } from '../../components/SmartImage';

export const AdminLoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setErrorMessage('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
      return;
    }

    setIsLoading(true);
    const res = await apiLogin(cleanUser, password);
    setIsLoading(false);

    if (res.success && res.user) {
      setUser(res.user);
      navigate(from, { replace: true });
    } else {
      setErrorMessage(res.error || 'Tài khoản hoặc mật khẩu không chính xác.');
    }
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
            <div className="mb-7 space-y-2">
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                Cổng Quản Trị Nội Bộ
              </p>
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#1A1A18]">
                Đăng nhập hệ thống
              </h1>
              <p className="text-xs leading-relaxed text-[#666560]">
                Vui lòng nhập tài khoản quản trị viên để tiếp tục điều hành VPhone Boutique.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-5 flex items-start gap-2.5 rounded-sm border border-[#9E1B1E]/30 bg-[#9E1B1E]/5 p-3.5 text-xs text-[#9E1B1E]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] uppercase text-[#1A1A18]"
                >
                  Tài khoản quản trị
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
                    placeholder="Nhập tên tài khoản"
                    className="w-full rounded-sm border border-[#E5E2DC] bg-[#F9F8F6] py-3 pl-10 pr-3.5 text-sm text-[#1A1A18] placeholder-[#9A9891] transition-colors focus:border-[#9E1B1E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] uppercase text-[#1A1A18]"
                >
                  Mật khẩu
                </label>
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
