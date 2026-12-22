import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HeartOff, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { cartApi, wishlistApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { EmptyState, ErrorState, ProductGridSkeleton } from '@/components/common/Feedback';
import { SeoHead } from '@/components/common/SeoHead';
import { formatVND, resolveImageUrl } from '@/lib/utils';

export const WishlistPage: React.FC = () => {
  const qc = useQueryClient();

  const { data: items, isLoading, isError, refetch } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.get,
  });

  const removeMut = useMutation({
    mutationFn: (productId: string) => wishlistApi.remove(productId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success('Đã xóa khỏi danh sách yêu thích');
    },
  });

  const addCartMut = useMutation({
    mutationFn: (variantId: string) => cartApi.addItem(variantId, 1),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Đã thêm sản phẩm vào giỏ hàng');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Danh sách yêu thích — FurniHome"
        description="Các mẫu nội thất bạn đã lưu tại FurniHome."
        noindex
      />
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-brown mb-1">Bộ sưu tập cá nhân</p>
        <h1 className="font-serif text-3xl text-ink">Sản phẩm yêu thích</h1>
      </div>

      {isLoading ? (
        <ProductGridSkeleton count={4} />
      ) : isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : !items || items.length === 0 ? (
        <EmptyState
          title="Danh sách yêu thích đang trống"
          description="Lưu lại những món đồ nội thất bạn ưng ý để dễ dàng cân nhắc khi bài trí căn phòng."
          action={
            <Link
              to="/products"
              className="rounded-full bg-olive px-6 py-2.5 text-sm font-medium text-white"
            >
              Khám phá sản phẩm
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((w) => {
            const p = w.product;
            const img = p.images?.[0]?.imageUrl;
            const defaultVariant = p.variants?.[0];
            return (
              <div
                key={w.id}
                className="flex flex-col rounded-2xl border border-beige bg-white overflow-hidden"
              >
                <Link to={`/products/${p.slug}`} className="aspect-[4/3] bg-ivory overflow-hidden">
                  <img
                    src={resolveImageUrl(img)}
                    alt={p.name}
                    className="h-full w-full object-cover hover:scale-105 transition duration-300"
                  />
                </Link>
                <div className="p-4 flex-1 flex flex-col">
                  <p className="text-[11px] uppercase tracking-wider text-brown mb-1">
                    {p.category?.name}
                  </p>
                  <Link
                    to={`/products/${p.slug}`}
                    className="text-sm font-medium text-ink hover:text-brown line-clamp-2 mb-2"
                  >
                    {p.name}
                  </Link>
                  <p className="text-base font-semibold text-ink tabular-nums mb-4">
                    {formatVND(p.minPrice)}
                  </p>
                  <div className="mt-auto flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      disabled={!defaultVariant || defaultVariant.stockQuantity === 0}
                      onClick={() => defaultVariant && addCartMut.mutate(defaultVariant.id)}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> Thêm giỏ
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => removeMut.mutate(w.productId)}
                      title="Xóa"
                    >
                      <HeartOff className="h-3.5 w-3.5 text-rose-600" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
