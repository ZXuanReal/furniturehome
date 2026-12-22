import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { ErrorState, Pagination, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { cn, formatDate, formatVND, NEXT_ORDER_STATUSES } from '@/lib/utils';

export const AdminOrdersPage: React.FC = () => {
  const qc = useQueryClient();
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-orders', status, search, page],
    queryFn: () =>
      adminApi.listOrders({
        status: status === 'ALL' ? undefined : status,
        search: search || undefined,
        page,
        limit: 12,
      }),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) =>
      adminApi.updateOrderStatus(id, nextStatus, 'Admin cập nhật trạng thái'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-orders'] });
      void qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success('Đã cập nhật trạng thái đơn hàng');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-ink">Giám sát & Quản lý Đơn hàng</h2>
          <p className="text-xs text-muted">Toàn bộ đơn hàng trên hệ thống với chuyển trạng thái an toàn.</p>
        </div>
        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm mã đơn, khách hàng..."
            className="w-full rounded-xl border border-stone-200 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED'].map(
          (st) => (
            <button
              key={st}
              onClick={() => {
                setStatus(st);
                setPage(1);
              }}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-medium',
                status === st
                  ? 'bg-olive text-white'
                  : 'border border-stone-200 bg-white text-stone-600'
              )}
            >
              {st}
            </button>
          )
        )}
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError || !data ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-3 whitespace-nowrap">Mã đơn</th>
                <th className="py-3 pr-3 whitespace-nowrap">Khách hàng</th>
                <th className="py-3 pr-3 whitespace-nowrap">Tổng tiền</th>
                <th className="py-3 pr-3 whitespace-nowrap">Thanh toán</th>
                <th className="py-3 pr-3 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 pr-3 whitespace-nowrap">Ngày đặt</th>
                <th className="py-3 text-right whitespace-nowrap">Chuyển bước</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((o) => {
                const nextOpts = NEXT_ORDER_STATUSES[o.orderStatus] ?? [];
                return (
                  <tr key={o.id} className="border-b border-stone-100 last:border-0">
                    <td className="py-3 pr-3 font-semibold whitespace-nowrap">{o.orderCode}</td>
                    <td className="py-3 pr-3">
                      <p className="font-medium whitespace-nowrap">{o.shippingRecipient}</p>
                      <p className="text-xs text-muted">{o.shippingPhone}</p>
                    </td>
                    <td className="py-3 pr-3 font-semibold tabular-nums whitespace-nowrap">
                      {formatVND(o.totalAmount)}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <StatusBadge status={o.paymentStatus} type="payment" />
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <StatusBadge status={o.orderStatus} type="order" />
                    </td>
                    <td className="py-3 pr-3 text-xs text-muted whitespace-nowrap">{formatDate(o.createdAt)}</td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {nextOpts.length > 0 ? (
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              updateMut.mutate({ id: o.id, nextStatus: e.target.value });
                              e.target.value = '';
                            }
                          }}
                          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs"
                        >
                          <option value="">Chọn thao tác...</option>
                          {nextOpts.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
};
