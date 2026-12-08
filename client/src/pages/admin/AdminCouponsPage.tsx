import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, TicketPercent, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input, Select } from '@/components/common/FormFields';
import { Modal } from '@/components/common/Modal';
import { TableSkeleton } from '@/components/common/Feedback';
import { formatDate, formatVND } from '@/lib/utils';

export const AdminCouponsPage: React.FC = () => {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('2000000');
  const [maxDiscount, setMaxDiscount] = useState('1000000');
  const [usageLimit, setUsageLimit] = useState('100');
  const [daysValid, setDaysValid] = useState('30');

  const { data: coupons, isLoading } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: adminApi.listCoupons,
  });

  const createMut = useMutation({
    mutationFn: () => {
      const startAt = new Date();
      const endAt = new Date(Date.now() + Number(daysValid) * 86400000);
      return adminApi.createCoupon({
        code,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        isActive: true,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-coupons'] });
      setModalOpen(false);
      setCode('');
      toast.success('Đã tạo mã khuyến mãi mới');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.updateCoupon(id, { isActive }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.success('Đã cập nhật trạng thái mã');
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => adminApi.deleteCoupon(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin-coupons'] });
      toast.success('Đã xóa mã giảm giá');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink">Quản lý Mã giảm giá (Coupons)</h2>
          <p className="text-xs text-muted">
            Thiết lập chương trình khuyến mãi, điều kiện đơn tối thiểu và giới hạn lượt dùng.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" /> Tạo mã giảm giá
        </Button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : (
        /* 3-Column Coupon Grid inspired by Screenshot 104001 */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {(coupons ?? []).map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-[#EDF2EC] border border-[#C8D6C6] p-2 text-[#2F4432]">
                    <TicketPercent className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-base font-bold text-ink">{c.code}</span>
                </div>
                <label className="inline-flex items-center cursor-pointer gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={c.isActive}
                    onChange={(e) =>
                      toggleMut.mutate({ id: c.id, isActive: e.target.checked })
                    }
                  />
                  {c.isActive ? 'Đang bật' : 'Tạm tắt'}
                </label>
              </div>

              <p className="text-sm text-muted">
                Giảm{' '}
                <strong className="text-ink">
                  {c.discountType === 'PERCENTAGE'
                    ? `${c.discountValue}%`
                    : formatVND(c.discountValue)}
                </strong>{' '}
                cho đơn từ {formatVND(c.minOrderAmount)}
              </p>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-3 text-xs">
                <div>
                  <p className="text-muted">Lượt sử dụng</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {c.usedCount} / {c.usageLimit ?? '∞'}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Hết hạn</p>
                  <p className="font-semibold text-ink mt-0.5">{formatDate(c.endAt)}</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => deleteMut.mutate(c.id)}
                  className="inline-flex items-center gap-1 text-xs text-[#9E4435] hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Xóa mã
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tạo mã giảm giá mới">
        <div className="space-y-4">
          <Input
            label="Mã code (VD: SUMMER15)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Loại giảm"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as typeof discountType)}
              options={[
                { value: 'PERCENTAGE', label: 'Theo phần trăm (%)' },
                { value: 'FIXED_AMOUNT', label: 'Số tiền cố định (VNĐ)' },
              ]}
            />
            <Input
              label="Giá trị giảm"
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
            />
            <Input
              label="Đơn tối thiểu (VNĐ)"
              type="number"
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
            />
            <Input
              label="Giảm tối đa (VNĐ)"
              type="number"
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(e.target.value)}
            />
            <Input
              label="Giới hạn lượt dùng"
              type="number"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
            />
            <Input
              label="Số ngày hiệu lực"
              type="number"
              value={daysValid}
              onChange={(e) => setDaysValid(e.target.value)}
            />
          </div>
          <Button className="w-full" loading={createMut.isPending} onClick={() => createMut.mutate()}>
            Lưu mã giảm giá
          </Button>
        </div>
      </Modal>
    </div>
  );
};
