import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { cartApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import { formatVND, resolveImageUrl } from '@/lib/utils';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: cart, isLoading, isError, refetch } = useQuery({
    queryKey: ['cart'],
    queryFn: cartApi.get,
  });

  const updateMut = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      cartApi.updateItem(id, quantity),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['cart'] }),
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const removeMut = useMutation({
    mutationFn: (id: string) => cartApi.removeItem(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Đã xóa sản phẩm khỏi giỏ hàng');
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  }

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const shippingEstimate = subtotal >= 5000000 || subtotal === 0 ? 0 : 150000;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-beige pb-4 flex items-baseline justify-between">
        <h1 className="font-serif text-3xl text-ink">
          Giỏ hàng của bạn{' '}
          <span className="text-lg font-sans font-normal text-muted">
            ({cart?.totalQuantity ?? 0} sản phẩm)
          </span>
        </h1>
        <Link to="/products" className="text-sm text-brown hover:text-ink underline">
          Tiếp tục mua sắm
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Giỏ hàng hiện đang trống"
          description="Hãy chọn sản phẩm nội thất và phiên bản kích thước, màu sắc phù hợp với ngôi nhà của bạn."
          action={
            <Link
              to="/products"
              className="rounded-full bg-olive px-6 py-2.5 text-sm font-medium text-white"
            >
              Xem sản phẩm
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Items List */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-beige bg-white p-4 shadow-card"
              >
                <Link
                  to={`/products/${item.productSlug}`}
                  className="h-28 w-full sm:w-32 shrink-0 overflow-hidden rounded-xl bg-ivory"
                >
                  <img
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.productName}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/products/${item.productSlug}`}
                        className="font-medium text-ink hover:text-brown"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-xs text-muted">
                        SKU: {item.variant.sku} · {item.variant.color} · {item.variant.material}
                      </p>
                      {item.variant.widthCm && (
                        <p className="text-xs text-muted">
                          Kích thước: {item.variant.widthCm} × {item.variant.depthCm} × {item.variant.heightCm} cm
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => removeMut.mutate(item.id)}
                      className="text-muted hover:text-rose-600 p-1"
                      title="Xóa"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-full border border-wood/40 px-2 py-0.5">
                      <button
                        disabled={item.quantity <= 1 || updateMut.isPending}
                        onClick={() =>
                          updateMut.mutate({ id: item.id, quantity: item.quantity - 1 })
                        }
                        className="p-1.5 text-ink disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        disabled={
                          item.quantity >= item.variant.stockQuantity || updateMut.isPending
                        }
                        onClick={() =>
                          updateMut.mutate({ id: item.id, quantity: item.quantity + 1 })
                        }
                        className="p-1.5 text-ink disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-muted tabular-nums">
                        Đơn giá: {formatVND(item.unitPrice)}
                      </p>
                      <p className="text-base font-semibold text-ink tabular-nums">
                        {formatVND(item.lineTotal)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="lg:col-span-4 rounded-3xl border border-beige bg-white p-6 shadow-card space-y-4 sticky top-24">
            <h2 className="font-serif text-xl text-ink">Tóm tắt đơn hàng</h2>
            <div className="space-y-2.5 border-y border-beige py-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Tạm tính</span>
                <span className="font-medium tabular-nums">{formatVND(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Phí vận chuyển & lắp đặt (dự kiến)</span>
                <span className="font-medium tabular-nums">
                  {shippingEstimate === 0 ? 'Miễn phí' : formatVND(shippingEstimate)}
                </span>
              </div>
              {subtotal < 5000000 && (
                <p className="text-[11px] text-brown">
                  Mua thêm {formatVND(5000000 - subtotal)} để được miễn phí vận chuyển & lắp đặt.
                </p>
              )}
            </div>
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-medium text-ink">Tổng dự kiến</span>
              <span className="text-2xl font-bold text-ink tabular-nums">
                {formatVND(subtotal + shippingEstimate)}
              </span>
            </div>
            <Button
              size="lg"
              className="w-full"
              onClick={() => navigate('/checkout')}
            >
              Tiến hành thanh toán <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
