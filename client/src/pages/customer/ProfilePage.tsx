import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Headphones, MapPin, Package, Plus, RotateCcw, Shield, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { authApi, customerAccountApi, customerOrdersApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input, Select } from '@/components/common/FormFields';
import { StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { SeoHead } from '@/components/common/SeoHead';
import { cn, formatDate, formatVND } from '@/lib/utils';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'profile' | 'addresses' | 'orders' | 'support' | 'aftersales'>('orders');

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Address form state
  const [addrForm, setAddrForm] = useState({
    recipientName: '',
    phone: '',
    province: 'TP. Hồ Chí Minh',
    district: '',
    ward: '',
    streetAddress: '',
    isDefault: true,
  });

  // Ticket form state
  const [ticketForm, setTicketForm] = useState({
    category: 'PRODUCT',
    subject: '',
    message: '',
    orderId: '',
  });

  const { data: addresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: customerAccountApi.listAddresses,
  });

  const { data: orders, isLoading: loadingOrders } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => customerOrdersApi.list(),
  });

  const { data: tickets } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: customerAccountApi.listTickets,
  });

  const { data: returns } = useQuery({
    queryKey: ['my-returns'],
    queryFn: customerAccountApi.listReturns,
  });

  const { data: warranties } = useQuery({
    queryKey: ['my-warranties'],
    queryFn: customerAccountApi.listWarranties,
  });

  const updateProfileMut = useMutation({
    mutationFn: () => customerAccountApi.updateProfile({ fullName, phone }),
    onSuccess: async () => {
      await refreshUser();
      toast.success('Đã cập nhật thông tin cá nhân');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const changePassMut = useMutation({
    mutationFn: () => authApi.changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Đổi mật khẩu thành công');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const addAddressMut = useMutation({
    mutationFn: () => customerAccountApi.createAddress(addrForm),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['addresses'] });
      setAddrForm({
        recipientName: '',
        phone: '',
        province: 'TP. Hồ Chí Minh',
        district: '',
        ward: '',
        streetAddress: '',
        isDefault: false,
      });
      toast.success('Đã thêm địa chỉ giao hàng');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const deleteAddressMut = useMutation({
    mutationFn: (id: string) => customerAccountApi.deleteAddress(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['addresses'] });
      toast.success('Đã xóa địa chỉ');
    },
  });

  const createTicketMut = useMutation({
    mutationFn: () =>
      customerAccountApi.createTicket({
        ...ticketForm,
        orderId: ticketForm.orderId || null,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['my-tickets'] });
      setTicketForm({ category: 'PRODUCT', subject: '', message: '', orderId: '' });
      toast.success('Đã gửi yêu cầu hỗ trợ tới đội ngũ FurniHome');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const tabs = [
    { id: 'orders', label: 'Đơn hàng của tôi', icon: Package },
    { id: 'profile', label: 'Hồ sơ & Bảo mật', icon: User },
    { id: 'addresses', label: 'Địa chỉ giao hàng', icon: MapPin },
    { id: 'support', label: 'Yêu cầu hỗ trợ', icon: Headphones },
    { id: 'aftersales', label: 'Đổi trả & Bảo hành', icon: Shield },
  ] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Tài khoản cá nhân — FurniHome"
        description="Quản lý hồ sơ, sổ địa chỉ, lịch sử đơn hàng và yêu cầu hỗ trợ tại FurniHome."
        noindex
      />
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-brown mb-1">Cổng khách hàng</p>
        <h1 className="font-serif text-3xl text-ink">Xin chào, {user?.fullName}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Tabs Sidebar */}
        <div className="lg:col-span-3 rounded-2xl border border-beige bg-white p-2 space-y-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition',
                tab === t.id
                  ? 'bg-olive text-white'
                  : 'text-ink hover:bg-beige/40'
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="lg:col-span-9 rounded-3xl border border-beige bg-white p-6 sm:p-8 shadow-card">
          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl text-ink">Lịch sử đơn hàng</h2>
              {loadingOrders ? (
                <TableSkeleton rows={4} />
              ) : !orders?.length ? (
                <p className="text-sm text-muted">Bạn chưa có đơn hàng nào.</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-beige p-4 hover:bg-ivory/50 transition"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-semibold text-ink">{order.orderCode}</span>
                          <StatusBadge status={order.orderStatus} type="order" />
                          <StatusBadge status={order.paymentStatus} type="payment" />
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          Ngày đặt: {formatDate(order.createdAt, true)} ·{' '}
                          {order.items?.length ?? 0} mặt hàng
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-base font-bold text-ink tabular-nums">
                          {formatVND(order.totalAmount)}
                        </span>
                        <Link
                          to={`/orders/${order.id}`}
                          className="rounded-full border border-wood/40 px-4 py-1.5 text-xs font-medium text-ink hover:bg-beige/40"
                        >
                          Theo dõi đơn
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h2 className="font-serif text-xl text-ink">Thông tin cá nhân</h2>
                <Input label="Email" value={user?.email ?? ''} disabled />
                <Input
                  label="Họ và tên"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                <Input
                  label="Số điện thoại"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <Button
                  loading={updateProfileMut.isPending}
                  onClick={() => updateProfileMut.mutate()}
                >
                  Lưu thay đổi
                </Button>
              </div>

              <div className="space-y-4">
                <h2 className="font-serif text-xl text-ink">Đổi mật khẩu</h2>
                <Input
                  label="Mật khẩu hiện tại"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <Input
                  label="Mật khẩu mới"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <Button
                  variant="secondary"
                  loading={changePassMut.isPending}
                  onClick={() => changePassMut.mutate()}
                >
                  Cập nhật mật khẩu
                </Button>
              </div>
            </div>
          )}

          {tab === 'addresses' && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl text-ink">Sổ địa chỉ giao hàng</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(addresses ?? []).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-2xl border border-beige p-4 flex justify-between gap-3"
                  >
                    <div className="text-sm">
                      <p className="font-semibold text-ink">
                        {a.recipientName}{' '}
                        {a.isDefault && (
                          <span className="ml-1 rounded-full bg-olive/10 px-2 py-0.5 text-[10px] text-olive">
                            Mặc định
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted mt-0.5">{a.phone}</p>
                      <p className="text-xs text-muted mt-1">
                        {a.streetAddress}, {a.ward}, {a.district}, {a.province}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteAddressMut.mutate(a.id)}
                      className="text-muted hover:text-rose-600 self-start"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="border-t border-beige pt-6 space-y-4">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-1.5">
                  <Plus className="h-4 w-4" /> Thêm địa chỉ mới
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Người nhận"
                    value={addrForm.recipientName}
                    onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                  />
                  <Input
                    label="Số điện thoại"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  />
                  <Input
                    label="Tỉnh / Thành phố"
                    value={addrForm.province}
                    onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })}
                  />
                  <Input
                    label="Quận / Huyện"
                    value={addrForm.district}
                    onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
                  />
                  <Input
                    label="Phường / Xã"
                    value={addrForm.ward}
                    onChange={(e) => setAddrForm({ ...addrForm, ward: e.target.value })}
                  />
                  <Input
                    label="Số nhà, tên đường"
                    value={addrForm.streetAddress}
                    onChange={(e) => setAddrForm({ ...addrForm, streetAddress: e.target.value })}
                  />
                </div>
                <Button
                  loading={addAddressMut.isPending}
                  onClick={() => addAddressMut.mutate()}
                >
                  Lưu địa chỉ mới
                </Button>
              </div>
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-6">
              <h2 className="font-serif text-2xl text-ink">Hỗ trợ khách hàng</h2>
              <div className="rounded-2xl bg-ivory p-5 space-y-3 border border-beige">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Chủ đề"
                    value={ticketForm.category}
                    onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                    options={[
                      { value: 'PRODUCT', label: 'Tư vấn sản phẩm / Kích thước' },
                      { value: 'ORDER', label: 'Trạng thái đơn hàng' },
                      { value: 'PAYMENT', label: 'Thanh toán' },
                      { value: 'RETURN', label: 'Đổi trả' },
                      { value: 'WARRANTY', label: 'Bảo hành' },
                    ]}
                  />
                  <Input
                    label="Tiêu đề"
                    value={ticketForm.subject}
                    onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                    placeholder="VD: Hỏi kích thước bàn ăn..."
                  />
                </div>
                <textarea
                  rows={3}
                  value={ticketForm.message}
                  onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                  placeholder="Nội dung chi tiết cần nhân viên hỗ trợ..."
                  className="w-full rounded-xl border border-wood/30 bg-white p-3 text-sm"
                />
                <Button
                  loading={createTicketMut.isPending}
                  onClick={() => createTicketMut.mutate()}
                >
                  Gửi yêu cầu hỗ trợ
                </Button>
              </div>

              <div className="space-y-3">
                {(tickets ?? []).map((t) => (
                  <div key={t.id} className="rounded-2xl border border-beige p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm text-ink">{t.subject}</p>
                      <StatusBadge status={t.status} type="generic" />
                    </div>
                    <p className="text-xs text-muted">{t.message}</p>
                    {t.staffReply && (
                      <div className="rounded-xl bg-[#EDF2EC] border border-[#C8D6C6] p-3 text-xs text-[#2F4432]">
                        <strong>Phản hồi từ nhân viên:</strong> {t.staffReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'aftersales' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-2xl text-ink flex items-center gap-2 mb-3">
                  <RotateCcw className="h-5 w-5 text-olive" /> Yêu cầu đổi trả
                </h2>
                {!returns?.length ? (
                  <p className="text-sm text-muted">
                    Chưa có yêu cầu đổi trả nào. Bạn có thể gửi yêu cầu từ trang chi tiết đơn hàng đã giao.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {returns.map((r) => (
                      <div key={r.id} className="rounded-2xl border border-beige p-4 flex justify-between items-center">
                        <div>
                          <p className="text-sm font-medium text-ink">
                            Đơn #{r.order?.orderCode} — {r.reason}
                          </p>
                          {r.resolutionNote && (
                            <p className="text-xs text-muted mt-1">Ghi chú: {r.resolutionNote}</p>
                          )}
                        </div>
                        <StatusBadge status={r.status} type="generic" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-beige pt-6">
                <h2 className="font-serif text-2xl text-ink flex items-center gap-2 mb-3">
                  <Shield className="h-5 w-5 text-olive" /> Yêu cầu bảo hành
                </h2>
                {!warranties?.length ? (
                  <p className="text-sm text-muted">Chưa có yêu cầu bảo hành nào.</p>
                ) : (
                  <div className="space-y-2">
                    {warranties.map((w) => (
                      <div key={w.id} className="rounded-2xl border border-beige p-4 flex justify-between items-center">
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {w.orderItem?.productName} — {w.reason}
                          </p>
                          {w.resolutionNote && (
                            <p className="text-xs text-muted mt-1">Xử lý: {w.resolutionNote}</p>
                          )}
                        </div>
                        <StatusBadge status={w.status} type="generic" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
