import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownUp, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input, Select } from '@/components/common/FormFields';
import { Modal } from '@/components/common/Modal';
import { StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { formatDate, formatVND } from '@/lib/utils';

export const AdminInventoryPage: React.FC = () => {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'stock' | 'ledger' | 'requests'>('stock');
  const [txModal, setTxModal] = useState<{ id: string; sku: string; productName: string } | null>(
    null
  );
  const [txType, setTxType] = useState<'IMPORT' | 'EXPORT' | 'ADJUSTMENT'>('IMPORT');
  const [txQty, setTxQty] = useState('10');
  const [txReason, setTxReason] = useState('');

  const { data: stock, isLoading } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: adminApi.listInventory,
  });

  const { data: transactions } = useQuery({
    queryKey: ['admin-inventory-tx'],
    queryFn: adminApi.listInventoryTx,
  });

  const { data: requests } = useQuery({
    queryKey: ['admin-inventory-requests'],
    queryFn: adminApi.listInventoryRequests,
  });

  const txMut = useMutation({
    mutationFn: () =>
      adminApi.createInventoryTx({
        variantId: txModal!.id,
        transactionType: txType,
        quantity: Number(txQty),
        reason: txReason,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-inventory'] });
      void qc.invalidateQueries({ queryKey: ['admin-inventory-tx'] });
      void qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setTxModal(null);
      setTxReason('');
      toast.success('Đã cập nhật tồn kho và ghi sổ cái');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const reviewReqMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      adminApi.reviewInventoryRequest(id, status, status === 'APPROVED' ? 'Đã duyệt nhập kho' : 'Chưa cần nhập thêm'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-inventory-requests'] });
      void qc.invalidateQueries({ queryKey: ['admin-inventory'] });
      void qc.invalidateQueries({ queryKey: ['admin-inventory-tx'] });
      toast.success('Đã xử lý đề xuất nhập kho');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-ink">Quản lý Kho hàng & Biến động tồn kho</h2>
        <p className="text-xs text-muted">
          Theo dõi tồn kho theo biến thể SKU, nhập/xuất/điều chỉnh và duyệt đề xuất từ nhân viên.
        </p>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'stock', label: 'Tồn kho hiện tại' },
          { key: 'ledger', label: 'Sổ cái biến động kho' },
          {
            key: 'requests',
            label: `Đề xuất nhập từ Staff (${
              requests?.filter((r) => r.status === 'PENDING').length ?? 0
            })`,
          },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-full px-4 py-2 text-xs font-medium ${
              tab === t.key
                ? 'bg-olive text-white'
                : 'border border-stone-200 bg-white text-stone-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : tab === 'stock' ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-4">SKU</th>
                <th className="py-3 pr-4">Sản phẩm</th>
                <th className="py-3 pr-4">Phiên bản</th>
                <th className="py-3 pr-4">Giá</th>
                <th className="py-3 pr-4">Tồn kho</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {(stock ?? []).map((v) => (
                <tr key={v.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-3 pr-4 font-mono text-xs font-semibold">{v.sku}</td>
                  <td className="py-3 pr-4 font-medium">{v.productName}</td>
                  <td className="py-3 pr-4 text-xs text-muted">
                    {v.color} · {v.material}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{formatVND(v.price)}</td>
                  <td className="py-3 pr-4 font-bold tabular-nums">{v.stockQuantity}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={v.stockStatus} type="stock" />
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setTxModal({ id: v.id, sku: v.sku, productName: v.productName })
                      }
                    >
                      <ArrowDownUp className="h-3.5 w-3.5" /> Nhập / Điều chỉnh
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'ledger' ? (
        /* Inventory Ledger inspired by Screenshot 103942 */
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-3">Thời gian</th>
                <th className="py-3 pr-3">SKU / Sản phẩm</th>
                <th className="py-3 pr-3">Loại</th>
                <th className="py-3 pr-3">Trước</th>
                <th className="py-3 pr-3">Thay đổi</th>
                <th className="py-3 pr-3">Sau</th>
                <th className="py-3 pr-3">Người thực hiện</th>
                <th className="py-3">Lý do</th>
              </tr>
            </thead>
            <tbody>
              {(transactions ?? []).map((t) => (
                <tr key={t.id} className="border-b border-stone-100 last:border-0 text-xs">
                  <td className="py-3 pr-3 text-muted">{formatDate(t.createdAt, true)}</td>
                  <td className="py-3 pr-3">
                    <p className="font-mono font-semibold text-ink">{t.sku}</p>
                    <p className="text-muted">{t.productName}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={t.transactionType} type="generic" />
                  </td>
                  <td className="py-3 pr-3 tabular-nums">{t.stockBefore}</td>
                  <td
                    className={`py-3 pr-3 font-bold tabular-nums ${
                      t.quantity >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {t.quantity >= 0 ? `+${t.quantity}` : t.quantity}
                  </td>
                  <td className="py-3 pr-3 font-bold tabular-nums">{t.stockAfter}</td>
                  <td className="py-3 pr-3">{t.performedBy}</td>
                  <td className="py-3 text-muted">{t.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                <th className="py-3 pr-4">SKU / Sản phẩm</th>
                <th className="py-3 pr-4">Nhân viên đề xuất</th>
                <th className="py-3 pr-4">Số lượng xin nhập</th>
                <th className="py-3 pr-4">Lý do</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 text-right">Duyệt</th>
              </tr>
            </thead>
            <tbody>
              {(requests ?? []).map((r) => (
                <tr key={r.id} className="border-b border-stone-100 last:border-0">
                  <td className="py-3 pr-4">
                    <p className="font-mono text-xs font-semibold">{r.sku}</p>
                    <p className="text-xs text-muted">{r.productName}</p>
                  </td>
                  <td className="py-3 pr-4 text-xs">{r.requestedByName}</td>
                  <td className="py-3 pr-4 font-bold text-emerald-700">+{r.requestedQty}</td>
                  <td className="py-3 pr-4 text-xs text-muted">{r.reason}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={r.status} type="generic" />
                  </td>
                  <td className="py-3 text-right space-x-2">
                    {r.status === 'PENDING' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => reviewReqMut.mutate({ id: r.id, status: 'APPROVED' })}
                        >
                          <Check className="h-3.5 w-3.5" /> Duyệt
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => reviewReqMut.mutate({ id: r.id, status: 'REJECTED' })}
                        >
                          <X className="h-3.5 w-3.5" /> Từ chối
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(txModal)}
        onClose={() => setTxModal(null)}
        title={`Điều chỉnh kho: ${txModal?.sku ?? ''}`}
      >
        <div className="space-y-4">
          <p className="text-sm font-medium text-ink">{txModal?.productName}</p>
          <Select
            label="Loại giao dịch"
            value={txType}
            onChange={(e) => setTxType(e.target.value as typeof txType)}
            options={[
              { value: 'IMPORT', label: 'Nhập kho (IMPORT)' },
              { value: 'EXPORT', label: 'Xuất kho (EXPORT)' },
              { value: 'ADJUSTMENT', label: 'Kiểm kê điều chỉnh (ADJUSTMENT)' },
            ]}
          />
          <Input
            label="Số lượng (với ADJUSTMENT có thể nhập âm để giảm)"
            type="number"
            value={txQty}
            onChange={(e) => setTxQty(e.target.value)}
          />
          <Input
            label="Lý do điều chỉnh"
            value={txReason}
            onChange={(e) => setTxReason(e.target.value)}
            placeholder="VD: Nhập lô hàng xưởng Bình Dương tháng 12"
          />
          <Button className="w-full" loading={txMut.isPending} onClick={() => txMut.mutate()}>
            Xác nhận cập nhật kho
          </Button>
        </div>
      </Modal>
    </div>
  );
};
