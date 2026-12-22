import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { catalogApi, productsApi, wishlistApi } from '@/features/api';
import { ProductCard } from '@/components/product/ProductCard';
import {
  EmptyState,
  ErrorState,
  Pagination,
  ProductGridSkeleton,
} from '@/components/common/Feedback';
import { SeoHead } from '@/components/common/SeoHead';
import { cn } from '@/lib/utils';

export const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const qc = useQueryClient();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showAllMaterials, setShowAllMaterials] = useState(false);
  const [showAllColors, setShowAllColors] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const style = searchParams.get('style') || '';
  const material = searchParams.get('material') || '';
  const color = searchParams.get('color') || '';
  const brandId = searchParams.get('brandId') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const maxWidth = searchParams.get('maxWidth') || '';
  const maxDepth = searchParams.get('maxDepth') || '';
  const maxHeight = searchParams.get('maxHeight') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || 1);

  const [localSearch, setLocalSearch] = useState(search);
  useEffect(() => setLocalSearch(search), [search]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set(key, val);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchParams({});
  };

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: catalogApi.getCategories,
  });
  const { data: brands } = useQuery({
    queryKey: ['brands'],
    queryFn: catalogApi.getBrands,
  });
  const { data: styles } = useQuery({
    queryKey: ['styles'],
    queryFn: catalogApi.getStyles,
  });
  const { data: filterMeta } = useQuery({
    queryKey: ['product-filters'],
    queryFn: productsApi.getFilters,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'products',
      {
        search,
        category,
        style,
        material,
        color,
        brandId,
        minPrice,
        maxPrice,
        maxWidth,
        maxDepth,
        maxHeight,
        sort,
        page,
      },
    ],
    queryFn: () =>
      productsApi.list({
        search: search || undefined,
        category: category || undefined,
        style: style || undefined,
        material: material || undefined,
        color: color || undefined,
        brandId: brandId || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        maxWidth: maxWidth || undefined,
        maxDepth: maxDepth || undefined,
        maxHeight: maxHeight || undefined,
        sort,
        page,
        limit: 12,
      }),
  });

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.get,
    enabled: isAuthenticated,
  });

  const toggleWishlistMut = useMutation({
    mutationFn: async (productId: string) => {
      const exists = wishlist?.some((w) => w.productId === productId);
      return exists ? wishlistApi.remove(productId) : wishlistApi.add(productId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success('Đã cập nhật yêu thích');
    },
    onError: () => toast.info('Vui lòng đăng nhập để lưu sản phẩm yêu thích'),
  });

  const wishlistedIds = new Set(wishlist?.map((w) => w.productId) ?? []);
  const rootCats = catData?.tree ?? [];

  const priceRanges = [
    { label: 'Tất cả mức giá', min: '', max: '' },
    { label: 'Dưới 1 triệu', min: '', max: '1000000' },
    { label: '1 – 2 triệu', min: '1000000', max: '2000000' },
    { label: '2 – 3.5 triệu', min: '2000000', max: '3500000' },
    { label: '3.5 – 5 triệu', min: '3500000', max: '5000000' },
  ];

  const activeFiltersCount = [
    search,
    category,
    style,
    material,
    color,
    brandId,
    minPrice,
    maxPrice,
    maxWidth,
    maxDepth,
    maxHeight,
  ].filter(Boolean).length;

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Search inside catalog */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2">
          Tìm kiếm
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam('search', localSearch.trim());
          }}
          className="relative"
        >
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Tên sản phẩm, SKU..."
            className="w-full rounded-xl border border-wood/30 bg-white pl-3 pr-9 py-2 text-sm focus:border-olive focus:outline-none"
          />
          <button
            type="submit"
            className="absolute right-2.5 top-2.5 text-muted hover:text-ink"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Categories */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2">
          Không gian & Danh mục
        </p>
        <div className="space-y-1 text-sm">
          <button
            onClick={() => updateParam('category', '')}
            className={cn(
              'block w-full text-left rounded-lg px-2.5 py-1.5 transition',
              !category ? 'bg-olive text-white font-medium' : 'text-ink hover:bg-beige/50'
            )}
          >
            Tất cả danh mục
          </button>
          {rootCats.map((cat) => (
            <div key={cat.id} className="space-y-0.5">
              <button
                onClick={() => updateParam('category', cat.slug)}
                className={cn(
                  'block w-full text-left rounded-lg px-2.5 py-1.5 font-medium transition',
                  category === cat.slug
                    ? 'bg-olive text-white'
                    : 'text-ink hover:bg-beige/50'
                )}
              >
                {cat.name}
              </button>
              {cat.children?.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => updateParam('category', sub.slug)}
                  className={cn(
                    'block w-full text-left rounded-lg pl-6 pr-2.5 py-1 text-xs transition',
                    category === sub.slug
                      ? 'bg-wood/30 text-ink font-semibold'
                      : 'text-muted hover:bg-beige/40 hover:text-ink'
                  )}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Dimensions Filter (Furniture Specific) */}
      <div className="rounded-2xl border border-beige bg-white p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-olive flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Lọc kích thước tối đa (cm)
        </p>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[11px] text-muted">Dài / Rộng</label>
            <input
              type="number"
              placeholder="260"
              value={maxWidth}
              onChange={(e) => updateParam('maxWidth', e.target.value)}
              className="mt-1 w-full rounded-lg border border-wood/30 px-2 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted">Sâu</label>
            <input
              type="number"
              placeholder="100"
              value={maxDepth}
              onChange={(e) => updateParam('maxDepth', e.target.value)}
              className="mt-1 w-full rounded-lg border border-wood/30 px-2 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] text-muted">Cao</label>
            <input
              type="number"
              placeholder="90"
              value={maxHeight}
              onChange={(e) => updateParam('maxHeight', e.target.value)}
              className="mt-1 w-full rounded-lg border border-wood/30 px-2 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Price Ranges */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2">
          Khoảng giá
        </p>
        <div className="space-y-1">
          {priceRanges.map((pr) => {
            const active = minPrice === pr.min && maxPrice === pr.max;
            return (
              <button
                key={pr.label}
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  if (pr.min) next.set('minPrice', pr.min);
                  else next.delete('minPrice');
                  if (pr.max) next.set('maxPrice', pr.max);
                  else next.delete('maxPrice');
                  next.set('page', '1');
                  setSearchParams(next);
                }}
                className={cn(
                  'block w-full text-left rounded-lg px-2.5 py-1.5 text-sm transition',
                  active ? 'bg-olive text-white font-medium' : 'text-ink hover:bg-beige/50'
                )}
              >
                {pr.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Style */}
      {styles && styles.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2">
            Phong cách
          </p>
          <div className="flex flex-wrap gap-1.5">
            {styles.map((s) => (
              <button
                key={s.id}
                onClick={() => updateParam('style', style === s.slug ? '' : s.slug)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs transition',
                  style === s.slug
                    ? 'border-olive bg-olive text-white'
                    : 'border-wood/30 bg-white text-ink hover:bg-beige/40'
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Material */}
      {filterMeta?.materials && filterMeta.materials.length > 0 && (() => {
        const LIMIT = 6;
        const all = filterMeta.materials;
        const ordered =
          material && all.includes(material) && !all.slice(0, LIMIT).includes(material)
            ? [material, ...all.filter((m) => m !== material)]
            : all;
        const visible = showAllMaterials ? ordered : ordered.slice(0, LIMIT);
        const hiddenCount = ordered.length - LIMIT;
        return (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2">
              Chất liệu
            </p>
            <div
              className={cn(
                'flex flex-wrap gap-1.5',
                showAllMaterials && 'max-h-44 overflow-y-auto pr-1 scrollbar-thin'
              )}
            >
              {visible.map((m) => (
                <button
                  key={m}
                  onClick={() => updateParam('material', material === m ? '' : m)}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs transition',
                    material === m
                      ? 'border-olive bg-olive text-white'
                      : 'border-wood/30 bg-white text-ink hover:bg-beige/40'
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllMaterials((v) => !v)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brown hover:text-olive transition"
              >
                {showAllMaterials ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" /> Thu gọn
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" /> Xem thêm (+{hiddenCount})
                  </>
                )}
              </button>
            )}
          </div>
        );
      })()}

      {/* Colors */}
      {filterMeta?.colors && filterMeta.colors.length > 0 && (() => {
        const LIMIT = 8;
        const all = filterMeta.colors;
        const ordered =
          color && all.some((c) => c.name === color) && !all.slice(0, LIMIT).some((c) => c.name === color)
            ? [
                all.find((c) => c.name === color)!,
                ...all.filter((c) => c.name !== color),
              ]
            : all;
        const visible = showAllColors ? ordered : ordered.slice(0, LIMIT);
        const hiddenCount = ordered.length - LIMIT;
        return (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2">
              Màu sắc
            </p>
            <div
              className={cn(
                'flex flex-wrap gap-1.5',
                showAllColors && 'max-h-44 overflow-y-auto pr-1 scrollbar-thin'
              )}
            >
              {visible.map((c) => (
                <button
                  key={c.name}
                  onClick={() => updateParam('color', color === c.name ? '' : c.name)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition',
                    color === c.name
                      ? 'border-olive bg-olive text-white'
                      : 'border-wood/30 bg-white text-ink hover:bg-beige/40'
                  )}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex || '#D6CFC2' }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllColors((v) => !v)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brown hover:text-olive transition"
              >
                {showAllColors ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" /> Thu gọn
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" /> Xem thêm (+{hiddenCount})
                  </>
                )}
              </button>
            )}
          </div>
        );
      })()}

      {/* Brands */}
      {brands && brands.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2">
            Thương hiệu
          </p>
          <select
            value={brandId}
            onChange={(e) => updateParam('brandId', e.target.value)}
            className="w-full rounded-xl border border-wood/30 bg-white px-3 py-2 text-sm"
          >
            <option value="">Tất cả thương hiệu</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  const activeCatName = catData?.flat?.find((c) => c.slug === category)?.name || '';
  const seoTitleParts = [
    search ? `Tìm kiếm "${search}"` : '',
    activeCatName || (category ? category : ''),
    style ? `Phong cách ${style}` : '',
  ].filter(Boolean);
  const seoTitle = seoTitleParts.length
    ? `${seoTitleParts.join(' · ')} — FurniHome`
    : 'Danh mục sản phẩm nội thất — FurniHome';
  const seoDescription = seoTitleParts.length
    ? `Khám phá nội thất ${seoTitleParts.join(', ')} tại FurniHome. Lọc theo kích thước R×S×C, chất liệu, màu sắc và giá minh bạch.`
    : 'Duyệt toàn bộ nội thất phòng khách, phòng ngủ, phòng ăn, làm việc và decor tại FurniHome. Lọc R×S×C, chất liệu, màu sắc và so sánh cùng loại.';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead title={seoTitle} description={seoDescription} type="website" />
      {/* Page Title & Quick Pills */}
      <div className="mb-8 border-b border-beige pb-6">
        <p className="text-xs uppercase tracking-widest text-brown mb-1">Cửa hàng FurniHome</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-ink">Tất cả sản phẩm nội thất</h1>
            <p className="mt-1 text-sm text-muted">
              Tìm kiếm theo không gian, kích thước căn phòng và phong cách thiết kế.
            </p>
          </div>
          <p className="text-xs text-muted">
            {data?.meta ? `Hiển thị ${data.items.length} / ${data.meta.total} sản phẩm` : ''}
          </p>
        </div>

        {/* Top Category Pills + Sort (inspired by Screenshot 094624) */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-white"
            >
              <Filter className="h-3.5 w-3.5" /> Bộ lọc ({activeFiltersCount})
            </button>
            <button
              onClick={() => updateParam('category', '')}
              className={cn(
                'rounded-full px-4 py-1.5 text-xs font-medium transition',
                !category
                  ? 'bg-ink text-white'
                  : 'border border-wood/30 bg-white text-ink hover:bg-beige/40'
              )}
            >
              Tất cả
            </button>
            {rootCats.map((c) => (
              <button
                key={c.id}
                onClick={() => updateParam('category', c.slug)}
                className={cn(
                  'rounded-full px-4 py-1.5 text-xs font-medium transition',
                  category === c.slug
                    ? 'bg-ink text-white'
                    : 'border border-wood/30 bg-white text-ink hover:bg-beige/40'
                )}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeFiltersCount > 0 && (
              <button
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 rounded-full border border-[#E6C5BC] bg-[#FBF1EE] px-3 py-1.5 text-xs font-medium text-[#943B2E] hover:bg-[#F5E4DF]"
              >
                <RotateCcw className="h-3 w-3" /> Xóa bộ lọc ({activeFiltersCount})
              </button>
            )}
            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="rounded-full border border-wood/30 bg-white px-4 py-1.5 text-xs font-medium text-ink focus:outline-none"
            >
              <option value="newest">Mới nhất</option>
              <option value="best_seller">Bán chạy nhất</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{filterSidebarContent}</aside>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden bg-black/40">
            <div className="w-80 max-w-full bg-ivory p-5 overflow-y-auto h-full">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-ink">Bộ lọc sản phẩm</h3>
                <button onClick={() => setMobileFiltersOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterSidebarContent}
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {isLoading ? (
            <ProductGridSkeleton count={6} />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="Không tìm thấy sản phẩm phù hợp"
              description="Thử nới rộng khoảng kích thước, bỏ bớt bộ lọc chất liệu hoặc tìm theo danh mục khác."
              action={
                <button
                  onClick={resetAllFilters}
                  className="rounded-full bg-olive px-5 py-2 text-xs font-medium text-white"
                >
                  Đặt lại bộ lọc
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {data.items.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistedIds.has(product.id)}
                    onToggleWishlist={(id) => toggleWishlistMut.mutate(id)}
                  />
                ))}
              </div>
              <Pagination
                page={data.meta.page}
                totalPages={data.meta.totalPages}
                onPageChange={(p) => updateParam('page', String(p))}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};
