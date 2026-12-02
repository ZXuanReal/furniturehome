import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { staffApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { EmptyState, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { formatDate, formatVND } from '@/lib/utils';

export const StaffReturnsPage: React.FC = () => {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const { data: returns, isLoading } = useQuery({
    queryKey: ['staff-returns'],
    queryFn: staffApi.listReturns,
  });

  const reviewMut = useMutation({
    mutationFn: () => staffApi.reviewReturn(selectedId!, note),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['staff-returns'] });
      setSelectedId(null);
      setNote('');
      toast.success('Đã ghi nhận kiểm tra ban đầu và chuyển Admin phê duyệt');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Tiếp nhận Yêu cầu Đổi trả</h2>
        <p className="text-xs text-slate-500">
          Nhân viên kiểm tra lý do & tình trạng ban đầu trước khi chuyển Quản trị viên phê duyệt.
        </p>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : !returns || returns.length === 0 ? (
        <EmptyState title="Chưa có yêu cầu đổi trả nào" />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Mã đơn</th>
                <th className="py-3 pr-4">Khách hàng</th>
                <th className="py-3 pr-4">Lý do đổi trả</th>
                <th className="py-3 pr-4">Giá trị đơn</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 pr-4">Ngày gửi</th>
                <th className="py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {returns.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-4 font-semibold">{r.order?.orderCode}</td>
                  <td className="py-3 pr-4">{r.customer?.fullName}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600 max-w-xs">{r.reason}</td>
                  <td className="py-3 pr-4 tabular-nums">{formatVND(r.order?.totalAmount)}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={r.status} type="generic" />
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">{formatDate(r.createdAt)}</td>
                  <td className="py-3 text-right">
                    {r.status === 'PENDING' && (
                      <Button size="sm" variant="outline" onClick={() => setSelectedId(r.id)}>
                        Kiểm tra & Chuyển Admin
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title="Ghi chú kiểm tra ban đầu"
      >
        <div className="space-y-4">
          <textarea
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Nhập kết quả liên hệ khách hàng và tình trạng thực tế..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          <Button
            className="w-full"
            loading={reviewMut.isPending}
            onClick={() => reviewMut.mutate()}
          >
            Chuyển trạng thái Đang kiểm tra (REVIEWING)
          </Button>
        </div>
      </Modal>
    </div>
  );
};
