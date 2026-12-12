import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import {
  apiAdminCreateCustomer,
  apiAdminDeleteCustomer,
  apiAdminGetCustomers,
  apiAdminUpdateCustomer,
  type AdminCustomerDto,
  type UserRole,
} from '../../api';

export function AdminCustomers() {
  const [customers, setCustomers] = useState<AdminCustomerDto[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCustomerDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('KHACH_HANG');

  const loadData = useCallback(async (q = search) => {
    setLoading(true);
    setError(null);
    const res = await apiAdminGetCustomers(q);
    if (res.success && res.data) {
      setCustomers(res.data);
    } else {
      setError(res.error || 'Không thể tải danh sách người dùng.');
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    void loadData('');
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setPassword('');
    setRole('KHACH_HANG');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (c: AdminCustomerDto) => {
    setEditing(c);
    setFullName(c.fullName || '');
    setPhone(c.phone || '');
    setEmail(c.email || '');
    setAddress(c.address || '');
    setPassword('');
    setRole(c.role === 'QUAN_TRI' ? 'QUAN_TRI' : 'KHACH_HANG');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    const res = editing
      ? await apiAdminUpdateCustomer(editing.id, {
          fullName,
          phone,
          email,
          address,
          password: password || undefined,
          role,
        })
      : await apiAdminCreateCustomer({ fullName, phone, email, address, password, role });
    setSaving(false);

    if (!res.success) {
      setFormError(res.error || 'Lưu thông tin thất bại.');
      return;
    }
    setModalOpen(false);
    void loadData();
  };

  const handleDelete = async (c: AdminCustomerDto) => {
    if (!window.confirm(`Xóa tài khoản "${c.fullName}" (${c.phone})?`)) return;
    const res = await apiAdminDeleteCustomer(c.id);
    if (!res.success) {
      setError(res.error || 'Không thể xóa người dùng.');
      return;
    }
    void loadData();
  };

  const handleQuickRoleChange = async (c: AdminCustomerDto, nextRole: UserRole) => {
    if ((c.role || 'KHACH_HANG') === nextRole) return;
    setError(null);
    const res = await apiAdminUpdateCustomer(c.id, {
      fullName: c.fullName,
      phone: c.phone,
      email: c.email || '',
      address: c.address || '',
      role: nextRole,
    });
    if (!res.success) {
      setError(res.error || 'Không thể cập nhật phân quyền.');
      return;
    }
    void loadData();
  };

  const adminCount = customers.filter((c) => c.role === 'QUAN_TRI').length;
  const customerCount = customers.filter((c) => (c.role || 'KHACH_HANG') === 'KHACH_HANG').length;
  const visibleAccounts = customers.filter((c) => {
    if (roleFilter === 'all') return true;
    return (c.role || 'KHACH_HANG') === roleFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1A1A18] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#9E1B1E]" />
            Quản lý Người dùng &amp; Khách hàng
          </h1>
          <p className="text-xs text-[#666560] mt-1">
            Xem, tạo mới, cập nhật thông tin, đặt lại mật khẩu và quản lý tài khoản khách hàng.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm người dùng</span>
        </button>
      </div>

      {/* Built-in Super Admin Info + Role Tabs */}
      <div className="bg-white border border-[#E5E2DC] rounded-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#9E1B1E] text-white font-semibold rounded-sm">
            <ShieldCheck className="w-3.5 h-3.5" />
            Quản trị hệ thống mặc định
          </span>
          <span className="text-[#1A1A18] font-semibold">admin / admin@vphone.vn</span>
          <span className="text-[#666560]">(Toàn quyền quản trị, tài khoản Khách hàng bị chặn đăng nhập /admin)</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all' as const, label: 'Tất cả', count: customers.length },
            { key: 'QUAN_TRI' as const, label: 'Quản trị viên', count: adminCount },
            { key: 'KHACH_HANG' as const, label: 'Khách hàng', count: customerCount },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRoleFilter(tab.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-sm border cursor-pointer transition-colors ${
                roleFilter === tab.key
                  ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                  : 'bg-[#F9F8F6] text-[#1A1A18] border-[#E5E2DC] hover:bg-[#F2EFE9]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 text-[10px] rounded-full tabular-nums ${
                  roleFilter === tab.key ? 'bg-white/20 text-white' : 'bg-[#E5E2DC] text-[#666560]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadData(search);
        }}
        className="bg-white border border-[#E5E2DC] rounded-sm p-4 flex flex-wrap items-center gap-3"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo họ tên, số điện thoại hoặc email..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm focus:outline-none focus:border-[#9E1B1E]"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#1A1A18] hover:bg-black text-white text-xs font-semibold rounded-sm cursor-pointer"
        >
          Tìm kiếm
        </button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              void loadData('');
            }}
            className="px-3 py-2 border border-[#E5E2DC] text-xs font-semibold text-[#666560] hover:text-[#1A1A18] rounded-sm cursor-pointer"
          >
            Đặt lại
          </button>
        )}
      </form>

      {error && (
        <div className="p-3 bg-[#9E1B1E]/10 border border-[#9E1B1E]/30 text-xs text-[#9E1B1E] rounded-sm">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#F9F8F6] border-b border-[#E5E2DC] text-[11px] uppercase tracking-wider text-[#666560]">
              <th className="py-3 px-4 font-semibold">Họ và tên</th>
              <th className="py-3 px-4 font-semibold">Số điện thoại</th>
              <th className="py-3 px-4 font-semibold">Email</th>
              <th className="py-3 px-4 font-semibold">Vai trò / Phân quyền</th>
              <th className="py-3 px-4 font-semibold">Địa chỉ</th>
              <th className="py-3 px-4 font-semibold text-center">Đơn hàng</th>
              <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E2DC]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#666560]">
                  Đang tải danh sách người dùng...
                </td>
              </tr>
            ) : visibleAccounts.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#666560]">
                  Chưa có tài khoản người dùng nào phù hợp.
                </td>
              </tr>
            ) : (
              visibleAccounts.map((c) => {
                const currentRole: UserRole = c.role === 'QUAN_TRI' ? 'QUAN_TRI' : 'KHACH_HANG';
                return (
                <tr key={c.id} className="hover:bg-[#F9F8F6]/70">
                  <td className="py-3 px-4 font-semibold text-[#1A1A18]">{c.fullName}</td>
                  <td className="py-3 px-4 text-[#1A1A18] font-mono">{c.phone}</td>
                  <td className="py-3 px-4 text-[#666560]">{c.email || '—'}</td>
                  <td className="py-3 px-4">
                    <select
                      value={currentRole}
                      onChange={(e) => void handleQuickRoleChange(c, e.target.value as UserRole)}
                      aria-label={`Phân quyền cho ${c.fullName}`}
                      className={`px-2.5 py-1 text-[11px] font-semibold border rounded-sm cursor-pointer focus:outline-none ${
                        currentRole === 'QUAN_TRI'
                          ? 'bg-red-50 text-[#9E1B1E] border-[#9E1B1E]/40'
                          : 'bg-[#F9F8F6] text-[#1A1A18] border-[#E5E2DC]'
                      }`}
                    >
                      <option value="KHACH_HANG">Khách hàng</option>
                      <option value="QUAN_TRI">Quản trị viên (Admin)</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-[#666560] max-w-[220px] truncate">{c.address || '—'}</td>
                  <td className="py-3 px-4 text-center font-semibold text-[#9E1B1E]">
                    {c.orderCount ?? 0}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E5E2DC] hover:border-[#1A1A18] text-[#1A1A18] rounded-sm cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#9E1B1E]/30 text-[#9E1B1E] hover:bg-[#9E1B1E] hover:text-white rounded-sm cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa</span>
                    </button>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg bg-white border border-[#E5E2DC] rounded-sm shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E2DC] flex items-center justify-between bg-[#F9F8F6]">
              <h2 className="text-sm font-bold text-[#1A1A18]">
                {editing ? 'Cập nhật thông tin người dùng' : 'Thêm người dùng mới'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-2.5 bg-[#9E1B1E]/10 border border-[#9E1B1E]/30 text-[#9E1B1E] rounded-sm">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1A1A18] mb-1">Họ và tên *</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E5E2DC] rounded-sm bg-[#F9F8F6] focus:bg-white focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1A1A18] mb-1">Số điện thoại *</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E5E2DC] rounded-sm bg-[#F9F8F6] focus:bg-white focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1A1A18] mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E5E2DC] rounded-sm bg-[#F9F8F6] focus:bg-white focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1A1A18] mb-1">
                    {editing ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}
                  </label>
                  <input
                    type="password"
                    required={!editing}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editing ? '••••••' : 'Tối thiểu 6 ký tự'}
                    className="w-full px-3 py-2 border border-[#E5E2DC] rounded-sm bg-[#F9F8F6] focus:bg-white focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#1A1A18] mb-1">Địa chỉ</label>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E5E2DC] rounded-sm bg-[#F9F8F6] focus:bg-white focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1A1A18] mb-1">Vai trò / Phân quyền *</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 border border-[#E5E2DC] rounded-sm bg-[#F9F8F6] focus:bg-white focus:border-[#9E1B1E] focus:outline-none"
                  >
                    <option value="KHACH_HANG">Khách hàng (Chỉ mua hàng)</option>
                    <option value="QUAN_TRI">Quản trị viên (Vào trang Admin)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#E5E2DC]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#E5E2DC] text-[#666560] font-semibold rounded-sm cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#9E1B1E] hover:bg-[#7A1215] disabled:opacity-50 text-white font-semibold rounded-sm cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

