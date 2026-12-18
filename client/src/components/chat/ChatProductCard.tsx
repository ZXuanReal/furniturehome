import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, Sparkles, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { cartApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import type { ChatSuggestedProduct } from '@/lib/api/chat.api';
import { formatVND, resolveImageUrl } from '@/lib/utils';

interface ChatProductCardProps {
  product: ChatSuggestedProduct;
  onTryOn: (variantId: string, productName: string) => void;
  onNavigate?: () => void;
}

export const ChatProductCard: React.FC<ChatProductCardProps> = ({
  product,
  onTryOn,
  onNavigate,
}) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const addToCartMut = useMutation({
    mutationFn: () => {
      if (!product.defaultVariantId) {
        throw new Error('Sản phẩm hiện chưa có phiên bản khả dụng');
      }
      return cartApi.addItem(product.defaultVariantId, 1);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success(`Đã thêm "${product.name}" vào giỏ hàng`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Không thể thêm vào giỏ hàng'));
    },
  });

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng');
      navigate('/login');
      onNavigate?.();
      return;
    }
    addToCartMut.mutate();
  };

  return (
    <div className="rounded-2xl border border-wood/25 bg-white p-2.5 shadow-sm transition hover:border-olive/40">
      <div className="flex gap-2.5">
        <img
          src={resolveImageUrl(product.imageUrl)}
          alt={product.name}
          className="h-16 w-16 shrink-0 rounded-xl object-cover bg-beige/40"
        />
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-xs font-semibold text-ink">{product.name}</h4>
          <p className="mt-0.5 text-xs font-bold text-[#333A32]">
            {formatVND(product.minPrice)}
          </p>
          {product.dimensions && (
            <p className="mt-0.5 text-[11px] text-muted">{product.dimensions}</p>
          )}
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        <Link
          to={`/products/${product.slug}`}
          onClick={onNavigate}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-wood/30 bg-[#F7F4EF] px-2 py-1.5 text-[11px] font-medium text-ink hover:bg-beige/60"
        >
          <ExternalLink className="h-3 w-3" />
          Chi tiết
        </Link>

        <button
          type="button"
          disabled={!product.defaultVariantId}
          onClick={() =>
            product.defaultVariantId && onTryOn(product.defaultVariantId, product.name)
          }
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#333A32] px-2 py-1.5 text-[11px] font-medium text-white hover:bg-[#333A32]/90 disabled:opacity-40"
        >
          <Sparkles className="h-3 w-3" />
          Thử phòng
        </button>

        <button
          type="button"
          disabled={!product.defaultVariantId || addToCartMut.isPending}
          onClick={handleAddToCart}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#333A32]/30 bg-white px-2 py-1.5 text-[11px] font-medium text-[#333A32] hover:bg-beige/40 disabled:opacity-40"
        >
          <ShoppingBag className="h-3 w-3" />
          {addToCartMut.isPending ? 'Đang thêm' : 'Thêm giỏ'}
        </button>
      </div>
    </div>
  );
};
