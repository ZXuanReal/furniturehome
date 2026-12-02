import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PlusCircle, Search } from 'lucide-react';
import { toast } from 'sonner';
import { staffApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/FormFields';
import { Modal } from '@/components/common/Modal';
import { ErrorState, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { formatDate, formatVND } from '@/lib/utils';

export const StaffInventoryPage: React.FC = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [requestTarget, setRequestTarget] = useState<{
    id: string;
    sku: string;
    productName: string;
  } | null>(null);
  const [requestedQty, setRequestedQty] = useState('10');
  const [reason, setReason] = useState('');

  const { data: stockList, isLoading, isError, refetch } = useQuery({
    queryKey: ['staff-inventory', search, lowStockOnly],
    queryFn: () =>
      staffApi.listInventory({ search: search || undefined, lowStockOnly }),
  });

  const { data: requests } = useQuery({
    queryKey: ['staff-inventory-requests'],
    queryFn: staffApi.listInventoryRequests,
  });

  const createReqMut = useMutation({
    mutationFn: () =>
      staffApi.createInventoryRequest({
        variantId: requestTarget!.id,
        requestedQty: Number(requestedQty),
        reason,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['staff-inventory-requests'] });
      setRequestTarget(null);
      setReason('');
      toast.success('Đã gửi đề xuất nhập kho tới Admin');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Tra cứu tồn kho theo biến thể</h2>
          <p className="text-xs text-slate-500">
            Kiểm tra tồn kho trước khi xác nhận đơn và gửi yêu cầu nhập thêm hàng cho Admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
            />
            Chỉ hiện sắp hết / hết hàng
          </label>
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sản phẩm, SKU..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : isError || !stockList ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">SKU</th>
                <th className="py-3 pr-4">Sản phẩm</th>
                <th className="py-3 pr-4">Biến thể</th>
                <th className="py-3 pr-4">Giá bán</th>
                <th className="py-3 pr-4">Tồn kho</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 text-right">Đề xuất</th>
              </tr>
            </thead>
            <tbody>
              {stockList.map((v) => (
                <tr key={v.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-700">{v.sku}</td>
                  <td className="py-3 pr-4 font-medium text-slate-900">{v.productName}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">
                    {v.color} · {v.material}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{formatVND(v.price)}</td>
                  <td className="py-3 pr-4 font-bold tabular-nums">
                    {v.stockQuantity}{' '}
                    <span className="text-[11px] font-normal text-slate-400">
                      (tối thiểu {v.minStockLevel})
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={v.stockStatus} type="stock" />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() =>
                        setRequestTarget({ id: v.id, sku: v.sku, productName: v.productName })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <PlusCircle className="h-3.5 w-3.5" /> Xin nhập hàng
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Sent Restock Requests */}
      {requests && requests.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Yêu cầu nhập hàng đã gửi</h3>
          <div className="space-y-2 text-xs">
            {requests.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-0">
                <div>
                  <span className="font-mono font-semibold">{r.sku}</span> · {r.productName} ·{' '}
                  <strong>+{r.requestedQty}</strong> ({r.reason})
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">{formatDate(r.createdAt)}</span>
                  <StatusBadge status={r.status} type="generic" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(requestTarget)}
        onClose={() => setRequestTarget(null)}
        title={`Yêu cầu nhập hàng: ${requestTarget?.sku ?? ''}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">{requestTarget?.productName}</p>
          <Input
            label="Số lượng đề xuất nhập"
            type="number"
            value={requestedQty}
            onChange={(e) => setRequestedQty(e.target.value)}
          />
          <Input
            label="Lý do đề xuất"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Khách đặt số lượng lớn / Sắp hết dưới ngưỡng tối thiểu"
          />
          <Button
            className="w-full"
            loading={createReqMut.isPending}
            onClick={() => createReqMut.mutate()}
          >
            Gửi yêu cầu cho Admin
          </Button>
        </div>
      </Modal>
    </div>
  );
};
