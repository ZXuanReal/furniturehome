import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Search } from 'lucide-react';
import { toast } from 'sonner';
import { staffApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { ErrorState, Pagination, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { cn, formatDate, formatVND, NEXT_ORDER_STATUSES } from '@/lib/utils';

const STATUS_TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'CONFIRMED', label: 'Đã xác nhận' },
  { key: 'PROCESSING', label: 'Đang chuẩn bị' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'COMPLETED', label: 'Hoàn thành' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

export const StaffOrdersPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') || 'ALL';
  const page = Number(searchParams.get('page') || 1);
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['staff-orders', status, search, page],
    queryFn: () =>
      staffApi.listOrders({
        status: status === 'ALL' ? undefined : status,
        search: search || undefined,
        page,
        limit: 12,
      }),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Quản lý & Xử lý đơn hàng</h2>
          <p className="text-xs text-slate-500">
            Xác nhận đơn, cập nhật trạng thái giao hàng đúng quy trình và lưu lịch sử.
          </p>
        </div>
        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên khách, SĐT..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-olive focus:outline-none"
          />
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setSearchParams({ status: t.key, page: '1' })}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-medium transition',
              status === t.key
                ? 'bg-olive text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4 whitespace-nowrap">Mã đơn</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Khách hàng</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Địa chỉ</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Tổng tiền</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Thanh toán</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 pr-4 whitespace-nowrap">Ngày đặt</th>
                  <th className="py-3 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-4 font-semibold text-ink whitespace-nowrap">{o.orderCode}</td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-ink whitespace-nowrap">{o.shippingRecipient}</p>
                      <p className="text-xs text-muted">{o.shippingPhone}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted max-w-[220px] truncate">
                      {o.shippingAddress}
                    </td>
                    <td className="py-3 pr-4 font-semibold tabular-nums whitespace-nowrap">{formatVND(o.totalAmount)}</td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <StatusBadge status={o.paymentStatus} type="payment" />
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <StatusBadge status={o.orderStatus} type="order" />
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted whitespace-nowrap">{formatDate(o.createdAt)}</td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/staff/orders/${o.id}`}
                        className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-wood/30 bg-[#F7F4EF] px-3 py-1.5 text-xs font-medium text-ink hover:bg-beige/60 transition"
                      >
                        Chi tiết
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={(p) => setSearchParams({ status, page: String(p) })}
          />
        </div>
      )}
    </div>
  );
};

export const StaffOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [statusNote, setStatusNote] = useState('');
  const [internalNote, setInternalNote] = useState('');

  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['staff-order-detail', id],
    queryFn: () => staffApi.getOrder(id!),
    enabled: Boolean(id),
  });

  const updateStatusMut = useMutation({
    mutationFn: (nextStatus: string) =>
      staffApi.updateOrderStatus(id!, nextStatus, statusNote || undefined),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['staff-order-detail', id] });
      void qc.invalidateQueries({ queryKey: ['staff-orders'] });
      void qc.invalidateQueries({ queryKey: ['staff-dashboard'] });
      setStatusNote('');
      toast.success('Đã cập nhật trạng thái đơn hàng');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const addNoteMut = useMutation({
    mutationFn: () => staffApi.addOrderNote(id!, internalNote),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['staff-order-detail', id] });
      setInternalNote('');
      toast.success('Đã lưu ghi chú nội bộ');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const verifyPaymentMut = useMutation({
    mutationFn: (approved: boolean) => staffApi.verifyOrderPayment(id!, approved),
    onSuccess: (_, approved) => {
      void qc.invalidateQueries({ queryKey: ['staff-order-detail', id] });
      void qc.invalidateQueries({ queryKey: ['staff-orders'] });
      toast.success(
        approved
          ? 'Đã xác nhận nhận được thanh toán'
          : 'Đã đánh dấu thanh toán thất bại'
      );
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) return <TableSkeleton rows={6} />;
  if (isError || !order) return <ErrorState onRetry={() => void refetch()} />;

  const nextOptions = NEXT_ORDER_STATUSES[order.orderStatus] ?? [];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Link to="/staff/orders" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 mb-2">
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách đơn
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Đơn hàng {order.orderCode}</h2>
            <p className="text-xs text-slate-500">
              Tạo lúc {formatDate(order.createdAt, true)} · Phương thức: {order.paymentMethod}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.orderStatus} type="order" />
            <StatusBadge status={order.paymentStatus} type="payment" />
          </div>
        </div>
      </div>

      {/* MoMo QR Payment Verification */}
      {order.paymentMethod === 'MOMO_QR' &&
        order.paymentStatus !== 'PAID' &&
        order.orderStatus !== 'CANCELLED' && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-sky-900">Đối soát thanh toán MoMo QR</h3>
              <p className="text-xs text-sky-800 mt-0.5">
                Kiểm tra sao kê số tiền {formatVND(order.totalAmount)} với nội dung{' '}
                <span className="font-mono font-semibold">FURNIHOME {order.orderCode}</span>.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={verifyPaymentMut.isPending}
                onClick={() => verifyPaymentMut.mutate(false)}
              >
                Chưa nhận được tiền
              </Button>
              <Button
                size="sm"
                loading={verifyPaymentMut.isPending}
                onClick={() => verifyPaymentMut.mutate(true)}
              >
                Xác nhận đã nhận tiền
              </Button>
            </div>
          </div>
        )}

      {/* Transition Actions */}
      {nextOptions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Cập nhật trạng thái xử lý</h3>
          <div className="flex flex-wrap gap-3 items-center">
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Ghi chú bước xử lý (tùy chọn)..."
              className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            {nextOptions.map((opt) => (
              <Button
                key={opt.value}
                variant={opt.value === 'CANCELLED' ? 'danger' : 'primary'}
                size="sm"
                loading={updateStatusMut.isPending}
                onClick={() => updateStatusMut.mutate(opt.value)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Chi tiết sản phẩm</h3>
          <div className="space-y-3">
            {(order.items ?? []).map((item) => (
              <div key={item.id} className="flex justify-between border-b border-slate-100 pb-3 text-sm last:border-0">
                <div>
                  <p className="font-medium text-slate-900">{item.productName}</p>
                  <p className="text-xs text-slate-500">
                    SKU: {item.sku} · {item.variantDescription}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {formatVND(item.unitPrice)} × {item.quantity}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">{formatVND(item.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3 flex justify-between font-bold text-slate-900">
            <span>Tổng thanh toán</span>
            <span className="tabular-nums">{formatVND(order.totalAmount)}</span>
          </div>
        </div>

        <div className="md:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 text-sm">
            <h3 className="font-semibold text-slate-900">Thông tin giao hàng</h3>
            <p className="font-medium">{order.shippingRecipient}</p>
            <p className="text-xs text-slate-500">{order.shippingPhone}</p>
            <p className="text-xs text-slate-600">{order.shippingAddress}</p>
            {order.note && <p className="text-xs text-[#7D5A2B]">Ghi chú khách: {order.note}</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Ghi chú nội bộ nhân viên</h3>
            {order.internalNote && (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">{order.internalNote}</p>
            )}
            <textarea
              rows={2}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Thêm ghi chú nội bộ..."
              className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            />
            <Button
              size="sm"
              variant="secondary"
              loading={addNoteMut.isPending}
              onClick={() => addNoteMut.mutate()}
            >
              Lưu ghi chú nội bộ
            </Button>
          </div>
        </div>
      </div>

      {/* History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">Lịch sử thay đổi trạng thái</h3>
        <div className="space-y-2 text-xs">
          {(order.statusHistory ?? []).map((h) => (
            <div key={h.id} className="flex items-center gap-3">
              <span className="w-36 text-slate-500">{formatDate(h.createdAt, true)}</span>
              <StatusBadge status={h.newStatus} type="order" />
              <span className="text-slate-700">{h.note || '—'}</span>
              {h.changedByName && <span className="text-slate-400">({h.changedByName})</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
