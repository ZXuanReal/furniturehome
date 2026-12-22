import React from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Heart, Scale, Star } from 'lucide-react';
import { useCompare } from '@/contexts/CompareContext';
import { productsApi } from '@/features/api';
import type { ProductDTO } from '@/lib/api/types';
import { cn, formatVND, resolveImageUrl } from '@/lib/utils';

interface ProductCardProps {
  product: ProductDTO;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const qc = useQueryClient();
  const { isInCompare, toggleCompare } = useCompare();
  const primaryImage =
    product.images?.find((i) => i.isPrimary)?.imageUrl ?? product.images?.[0]?.imageUrl;
  const minPrice = product.minPrice ?? Number(product.variants?.[0]?.price ?? 0);
  const origPrice = product.maxOriginalPrice;
  const hasDiscount = origPrice && origPrice > minPrice;
  const discountPct = hasDiscount
    ? Math.round(((origPrice - minPrice) / origPrice) * 100)
    : 0;
  const inCompare = isInCompare(product.id);
  const outOfStock = (product.totalStock ?? 0) === 0;

  const handlePrefetch = () => {
    void qc.prefetchQuery({
      queryKey: ['product-detail', product.slug],
      queryFn: () => productsApi.detail(product.slug),
      staleTime: 120_000,
    });
  };

  return (
    <div
      onMouseEnter={handlePrefetch}
      onFocus={handlePrefetch}
      className="group flex flex-col rounded-2xl bg-white border border-beige/70 overflow-hidden transition-all duration-300 hover:shadow-soft hover:-translate-y-0.5"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-ivory">
        <Link
          to={`/products/${product.slug}`}
          state={{ previewProduct: product }}
          className="block h-full w-full"
        >
          <img
            src={resolveImageUrl(primaryImage)}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {hasDiscount && (
            <span className="rounded-full bg-[#9E4435] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              -{discountPct}%
            </span>
          )}
          {product.isFeatured && !hasDiscount && (
            <span className="rounded-full bg-olive px-2.5 py-0.5 text-[11px] font-medium text-white">
              Nổi bật
            </span>
          )}
          {outOfStock && (
            <span className="rounded-full bg-stone-800/80 px-2.5 py-0.5 text-[11px] font-medium text-white">
              Hết hàng
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          {onToggleWishlist && (
            <button
              onClick={() => onToggleWishlist(product.id)}
              title="Yêu thích"
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105',
                isWishlisted ? 'text-[#9E4435]' : 'text-ink hover:text-[#9E4435]'
              )}
            >
              <Heart className={cn('h-4 w-4', isWishlisted && 'fill-current')} />
            </button>
          )}
          <button
            onClick={() =>
              toggleCompare({
                id: product.id,
                name: product.name,
                slug: product.slug,
                imageUrl: primaryImage,
                minPrice,
                categoryId: product.category?.id ?? null,
                categoryName: product.category?.name ?? null,
                categorySlug: product.category?.slug ?? null,
              })
            }
            title="So sánh sản phẩm"
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-105',
              inCompare ? 'bg-olive text-white' : 'text-ink hover:bg-olive hover:text-white'
            )}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-brown mb-1">
          <span>{product.category?.name ?? 'Nội thất'}</span>
          {(product.reviewCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1 text-ink font-medium">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.avgRating} ({product.reviewCount})
            </span>
          )}
        </div>

        <Link
          to={`/products/${product.slug}`}
          state={{ previewProduct: product }}
          className="text-sm font-medium text-ink hover:text-brown line-clamp-2 leading-snug mb-2"
        >
          {product.name}
        </Link>

        {/* Color swatches preview */}
        {product.variants && product.variants.length > 0 && (
          <div className="flex items-center gap-1.5 mb-3">
            {product.variants.slice(0, 4).map((v) => (
              <span
                key={v.id}
                title={v.color ?? ''}
                className="h-3.5 w-3.5 rounded-full border border-stone-300"
                style={{ backgroundColor: v.colorHex || '#D6CFC2' }}
              />
            ))}
            {product.variants.length > 4 && (
              <span className="text-[11px] text-muted">+{product.variants.length - 4}</span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-baseline gap-2">
          <span className="text-base font-semibold text-ink tabular-nums">
            {formatVND(minPrice)}
          </span>
          {hasDiscount && (
            <span className="text-xs text-muted line-through tabular-nums">
              {formatVND(origPrice)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
