import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  Ruler,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCompare } from '@/contexts/CompareContext';
import { cartApi, productsApi, wishlistApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import type { ProductDTO } from '@/lib/api/types';
import { Button } from '@/components/common/Button';
import { ErrorState } from '@/components/common/Feedback';
import { ProductCard } from '@/components/product/ProductCard';
import { cn, formatDate, formatVND, resolveImageUrl } from '@/lib/utils';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { isInCompare, toggleCompare } = useCompare();
  const previewProduct = (location.state as { previewProduct?: ProductDTO } | null)?.previewProduct;

  const { data: product, isLoading, isError, refetch } = useQuery({
    queryKey: ['product-detail', slug],
    queryFn: () => productsApi.detail(slug!),
    enabled: Boolean(slug),
    staleTime: 120_000,
    placeholderData: previewProduct && previewProduct.slug === slug ? previewProduct : undefined,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['product-reviews', product?.id],
    queryFn: () => productsApi.getReviews(product!.id),
    enabled: Boolean(product?.id),
  });

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.get,
    enabled: isAuthenticated,
  });

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeImage, setActiveImage] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'dims' | 'care' | 'shipping'>('desc');

  // Room size checker state
  const [roomWidthCm, setRoomWidthCm] = useState<string>('320');
  const [roomLengthCm, setRoomLengthCm] = useState<string>('400');

  useEffect(() => {
    if (product?.variants?.length && !product.variants.some((v) => v.id === selectedVariantId)) {
      setSelectedVariantId(product.variants[0].id);
    }
    if (product?.images?.length && !product.images.some((i) => i.imageUrl === activeImage)) {
      const primary = product.images.find((i) => i.isPrimary) ?? product.images[0];
      setActiveImage(primary.imageUrl);
    }
  }, [product, selectedVariantId, activeImage]);

  useEffect(() => {
    // Reset when navigating to another product
    setSelectedVariantId('');
    setActiveImage('');
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [slug]);

  const addToCartMut = useMutation({
    mutationFn: () => cartApi.addItem(selectedVariantId, quantity),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Đã thêm sản phẩm vào giỏ hàng');
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Không thể thêm vào giỏ hàng')),
  });

  const toggleWishlistMut = useMutation({
    mutationFn: async (productId: string) => {
      const exists = wishlist?.some((w) => w.productId === productId);
      return exists ? wishlistApi.remove(productId) : wishlistApi.add(productId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success('Đã cập nhật danh sách yêu thích');
    },
    onError: () => toast.info('Vui lòng đăng nhập để sử dụng tính năng yêu thích'),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] rounded-3xl bg-beige/60" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-6 w-1/3 rounded bg-beige/60" />
            <div className="h-10 w-3/4 rounded bg-beige/70" />
            <div className="h-8 w-1/2 rounded bg-beige/50" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState message="Không tìm thấy sản phẩm yêu cầu." onRetry={() => void refetch()} />
      </div>
    );
  }

  const variants = product.variants ?? [];
  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  const images = product.images ?? [];
  const isWishlisted = wishlist?.some((w) => w.productId === product.id) ?? false;
  const inCompare = isInCompare(product.id);

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast.info('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng');
      navigate('/login');
      return;
    }
    if (!activeVariant) return;
    addToCartMut.mutate();
  };

  // Room Fit Calculation
  const rw = Number(roomWidthCm) || 0;
  const rl = Number(roomLengthCm) || 0;
  const prodW = Number(activeVariant?.widthCm ?? 0);
  const prodD = Number(activeVariant?.depthCm ?? 0);
  const walkwayNeed = 60; // 60cm recommended clearance
  const fitsRoom =
    rw > 0 &&
    rl > 0 &&
    prodW > 0 &&
    prodD > 0 &&
    ((prodW <= rw && prodD + walkwayNeed <= rl) || (prodW <= rl && prodD + walkwayNeed <= rw));
  const barelyFits =
    !fitsRoom &&
    rw > 0 &&
    rl > 0 &&
    prodW > 0 &&
    prodD > 0 &&
    ((prodW <= rw && prodD <= rl) || (prodW <= rl && prodD <= rw));

  const specsEntries = Object.entries((product.specifications as Record<string, string>) ?? {});

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-muted">
        <Link to="/" className="hover:text-ink">Trang chủ</Link>
        <span>/</span>
        <Link to="/products" className="hover:text-ink">Sản phẩm</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/products?category=${product.category.slug}`} className="hover:text-ink">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-ink font-medium truncate">{product.name}</span>
      </nav>

      {/* Main 2-Col Section (inspired by Screenshot 103240) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-beige bg-white shadow-card">
            <img
              src={resolveImageUrl(activeImage || images[0]?.imageUrl)}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {images.map((img) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(img.imageUrl)}
                  className={cn(
                    'aspect-square overflow-hidden rounded-2xl border-2 transition',
                    (activeImage || images[0]?.imageUrl) === img.imageUrl
                      ? 'border-olive ring-2 ring-olive/20'
                      : 'border-beige hover:border-wood'
                  )}
                >
                  <img
                    src={resolveImageUrl(img.imageUrl)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Variant & Purchase Box */}
        <div className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-brown mb-1.5">
              <span>{product.category?.name} · {product.brand?.name || 'FurniHome'}</span>
              {activeVariant && <span className="font-mono">SKU: {activeVariant.sku}</span>}
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl text-ink leading-tight">
              {product.name}
            </h1>
            <div className="mt-2.5 flex items-center gap-3 text-sm">
              <div className="inline-flex items-center gap-1">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-semibold">{reviewsData?.avgRating || product.avgRating || '5.0'}</span>
                <span className="text-muted">({reviewsData?.total ?? product.reviewCount ?? 0} đánh giá)</span>
              </div>
              {product.styles?.map((st) => (
                <span
                  key={st.id}
                  className="rounded-full bg-beige/70 px-2.5 py-0.5 text-[11px] font-medium text-brown"
                >
                  {st.name}
                </span>
              ))}
            </div>
          </div>

          {/* Price */}
          {activeVariant && (
            <div className="flex items-baseline gap-3 border-y border-beige py-4">
              <span className="text-3xl font-bold text-ink tabular-nums">
                {formatVND(activeVariant.price)}
              </span>
              {activeVariant.originalPrice &&
                activeVariant.originalPrice > activeVariant.price && (
                  <>
                    <span className="text-base text-muted line-through tabular-nums">
                      {formatVND(activeVariant.originalPrice)}
                    </span>
                    <span className="rounded-full bg-[#FBF1EE] border border-[#E6C5BC] px-2.5 py-0.5 text-xs font-semibold text-[#943B2E]">
                      Tiết kiệm{' '}
                      {formatVND(activeVariant.originalPrice - activeVariant.price)}
                    </span>
                  </>
                )}
            </div>
          )}

          {/* Variants Selector */}
          {variants.length > 0 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brown mb-2.5">
                  Chọn phiên bản (Màu sắc · Chất liệu · Kích thước)
                </p>
                <div className="space-y-2">
                  {variants.map((v, idx) => {
                    const selected = activeVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setQuantity(1);
                          if (images.length > 0) {
                            const matchedImg =
                              images.find((im) => im.variantId === v.id) ??
                              images[idx % images.length];
                            if (matchedImg) {
                              setActiveImage(matchedImg.imageUrl);
                            }
                          }
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-2xl border p-3 text-left transition',
                          selected
                            ? 'border-olive bg-olive/5 ring-1 ring-olive'
                            : 'border-beige bg-white hover:border-wood'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="h-6 w-6 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: v.colorHex || '#D6CFC2' }}
                          />
                          <div>
                            <p className="text-sm font-medium text-ink">
                              {v.color || 'Tiêu chuẩn'} — {v.material || 'Gỗ tự nhiên'}
                            </p>
                            <p className="text-xs text-muted">
                              Kích thước: {v.widthCm ?? '—'} × {v.depthCm ?? '—'} × {v.heightCm ?? '—'} cm
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-ink tabular-nums">
                            {formatVND(v.price)}
                          </p>
                          <p
                            className={cn(
                              'text-[11px]',
                              v.stockQuantity > 0 ? 'text-[#2F4432]' : 'text-[#943B2E]'
                            )}
                          >
                            {v.stockQuantity > 0 ? `Còn ${v.stockQuantity}` : 'Hết hàng'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center rounded-full border border-wood/40 bg-white px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 text-ink hover:text-brown"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(activeVariant?.stockQuantity ?? 1, q + 1)
                  )
                }
                className="p-2 text-ink hover:text-brown"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              size="lg"
              className="flex-1"
              disabled={!activeVariant || activeVariant.stockQuantity === 0}
              loading={addToCartMut.isPending}
              onClick={handleAddToCart}
            >
              <ShoppingBag className="h-4 w-4" />
              {activeVariant?.stockQuantity === 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ hàng'}
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => toggleWishlistMut.mutate(product.id)}
            >
              <Heart className={cn('h-4 w-4', isWishlisted && 'fill-[#9E4435] text-[#9E4435]')} />
              {isWishlisted ? 'Đã yêu thích' : 'Lưu yêu thích'}
            </Button>
            <Button
              variant={inCompare ? 'secondary' : 'outline'}
              size="sm"
              className="flex-1"
              onClick={() =>
                toggleCompare({
                  id: product.id,
                  name: product.name,
                  slug: product.slug,
                  imageUrl: images[0]?.imageUrl,
                  minPrice: Number(activeVariant?.price ?? product.minPrice ?? 0),
                  categoryId: product.category?.id ?? null,
                  categoryName: product.category?.name ?? null,
                  categorySlug: product.category?.slug ?? null,
                })
              }
            >
              <Scale className="h-4 w-4" />
              {inCompare ? 'Đang trong so sánh' : 'So sánh sản phẩm'}
            </Button>
          </div>

          {/* Commitments */}
          <div className="space-y-2 rounded-2xl bg-white border border-beige p-4 text-xs text-muted">
            <div className="flex items-center gap-2 text-ink">
              <Check className="h-4 w-4 text-[#2F4432]" />
              <span>Bảo hành chính hãng {product.warrantyMonths} tháng cho kết cấu & khung</span>
            </div>
            <div className="flex items-center gap-2 text-ink">
              <Truck className="h-4 w-4 text-olive" />
              <span>Miễn phí giao lắp nội thành cho đơn hàng từ 5.000.000 ₫</span>
            </div>
            <div className="flex items-center gap-2 text-ink">
              <ShieldCheck className="h-4 w-4 text-wood" />
              <span>Đổi trả trong 7 ngày nếu lỗi kỹ thuật hoặc không đúng kích thước công bố</span>
            </div>
          </div>

          {/* Furniture Specific Feature: Interactive Room Size Checker */}
          {activeVariant && prodW > 0 && prodD > 0 && (
            <div className="rounded-2xl border border-wood/40 bg-beige/35 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-olive" />
                <h3 className="text-sm font-semibold text-ink">
                  Kiểm tra kích thước phòng phù hợp
                </h3>
              </div>
              <p className="text-xs text-muted">
                Sản phẩm có kích thước phủ bì{' '}
                <strong className="text-ink">
                  {prodW} × {prodD} cm
                </strong>
                . Nhập diện tích khu vực dự kiến đặt đồ:
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-brown">Chiều rộng khu vực (cm)</label>
                  <input
                    type="number"
                    value={roomWidthCm}
                    onChange={(e) => setRoomWidthCm(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-wood/30 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-brown">Chiều dài khu vực (cm)</label>
                  <input
                    type="number"
                    value={roomLengthCm}
                    onChange={(e) => setRoomLengthCm(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-wood/30 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
              {rw > 0 && rl > 0 && (
                <div
                  className={cn(
                    'flex items-start gap-2 rounded-xl p-3 text-xs font-medium',
                    fitsRoom
                      ? 'bg-[#EDF2EC] text-[#2F4432] border border-[#C8D6C6]'
                      : barelyFits
                      ? 'bg-[#F7F1E4] text-[#7D5A2B] border border-[#E4D3B3]'
                      : 'bg-[#FBF1EE] text-[#943B2E] border border-[#E6C5BC]'
                  )}
                >
                  {fitsRoom ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>
                        Vừa vặn lý tưởng! Không gian còn tối thiểu 60 cm lối đi thoáng đãng.
                      </span>
                    </>
                  ) : barelyFits ? (
                    <>
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>
                        Đặt vừa nhưng khoảng trống lối đi dưới 60 cm, có thể hơi chật khi di chuyển.
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>
                        Kích thước sản phẩm lớn hơn khu vực dự kiến. Hãy cân nhắc phiên bản nhỏ hơn.
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Description / Dimensions / Materials / Shipping */}
      <section className="mt-14 rounded-3xl border border-beige bg-white p-6 sm:p-8">
        <div className="flex flex-wrap gap-6 border-b border-beige pb-3 text-sm">
          {[
            { id: 'desc', label: 'Mô tả & Thông số' },
            { id: 'dims', label: 'Kích thước chi tiết' },
            { id: 'care', label: 'Chất liệu & Bảo quản' },
            { id: 'shipping', label: 'Vận chuyển & Bảo hành' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as typeof activeTab)}
              className={cn(
                'pb-2 font-medium transition border-b-2 -mb-[14px]',
                activeTab === t.id
                  ? 'border-olive text-ink'
                  : 'border-transparent text-muted hover:text-ink'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="pt-6 text-sm text-muted leading-relaxed">
          {activeTab === 'desc' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <p className="whitespace-pre-line">{product.description}</p>
              {specsEntries.length > 0 && (
                <div className="space-y-3">
                  {specsEntries.map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-beige/70 pb-2">
                      <span className="font-medium text-ink">{k}</span>
                      <span>{String(v)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {activeTab === 'dims' && activeVariant && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-ivory p-4">
                <p className="text-xs text-brown">Chiều rộng / Dài</p>
                <p className="text-xl font-semibold text-ink mt-1">{activeVariant.widthCm ?? '—'} cm</p>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <p className="text-xs text-brown">Chiều sâu</p>
                <p className="text-xl font-semibold text-ink mt-1">{activeVariant.depthCm ?? '—'} cm</p>
              </div>
              <div className="rounded-2xl bg-ivory p-4">
                <p className="text-xs text-brown">Chiều cao</p>
                <p className="text-xl font-semibold text-ink mt-1">{activeVariant.heightCm ?? '—'} cm</p>
              </div>
            </div>
          )}
          {activeTab === 'care' && (
            <ul className="list-disc pl-5 space-y-2">
              <li>Tránh đặt sản phẩm trực tiếp dưới ánh nắng gay gắt hoặc sát nguồn nhiệt cao.</li>
              <li>Lau sạch bề mặt gỗ định kỳ bằng khăn ẩm mềm, sau đó lau khô ngay.</li>
              <li>Với bề mặt vải nỉ/bouclé, hút bụi bằng đầu chổi mềm hàng tuần và xử lý vết bẩn bằng dung dịch chuyên dụng.</li>
            </ul>
          )}
          {activeTab === 'shipping' && (
            <ul className="list-disc pl-5 space-y-2">
              <li>Thời gian giao hàng nội thành từ 1–3 ngày làm việc kể từ lúc xác nhận.</li>
              <li>Miễn phí vận chuyển & lắp đặt cho đơn hàng từ 5.000.000 ₫.</li>
              <li>Bảo hành {product.warrantyMonths} tháng cho kết cấu khung gỗ và phụ kiện ray bản lề.</li>
            </ul>
          )}
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="mt-14">
        <h2 className="font-serif text-2xl sm:text-3xl text-ink mb-6">
          Đánh giá từ khách hàng đã mua
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-3xl border border-beige bg-white p-6 sm:p-8">
          <div className="lg:col-span-4 space-y-4">
            <div>
              <p className="text-5xl font-bold text-ink tabular-nums">
                {reviewsData?.avgRating || '5.0'}
              </p>
              <div className="flex items-center gap-1 mt-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-xs text-muted mt-1">
                Dựa trên {reviewsData?.total ?? 0} đánh giá xác thực
              </p>
            </div>
            <div className="space-y-1.5">
              {(reviewsData?.distribution ?? []).map((d) => {
                const pct =
                  reviewsData && reviewsData.total > 0
                    ? Math.round((d.count / reviewsData.total) * 100)
                    : 0;
                return (
                  <div key={d.star} className="flex items-center gap-2 text-xs">
                    <span className="w-8">{d.star} ★</span>
                    <div className="flex-1 h-2 rounded-full bg-ivory overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-8 text-right text-muted">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 space-y-4">
            {!reviewsData?.items.length ? (
              <p className="text-sm text-muted">
                Chưa có nhận xét nào cho sản phẩm này. Khách hàng sau khi nhận hàng thành công có thể gửi đánh giá trong trang chi tiết đơn hàng.
              </p>
            ) : (
              reviewsData.items.map((rev) => (
                <div key={rev.id} className="border-b border-beige/70 pb-4 last:border-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink">{rev.userName}</span>
                      <span className="rounded-full bg-[#EDF2EC] border border-[#C8D6C6] px-2 py-0.5 text-[10px] font-medium text-[#2F4432]">
                        Đã mua hàng
                      </span>
                    </div>
                    <span className="text-xs text-muted">{formatDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-0.5 my-1">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-[#B8863B] text-[#B8863B]" />
                    ))}
                  </div>
                  {rev.comment && <p className="text-sm text-ink/90 mt-1">{rev.comment}</p>}
                  {rev.imageUrl && (
                    <img
                      src={resolveImageUrl(rev.imageUrl)}
                      alt="Ảnh thực tế"
                      className="mt-2 h-24 w-24 rounded-xl object-cover border border-beige"
                    />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Coordinated Space Recommendations */}
      {product.coordinatedProducts && product.coordinatedProducts.length > 0 && (
        <section className="mt-14">
          <div className="mb-6">
            <p className="text-xs uppercase tracking-widest text-brown mb-1">
              Phối hợp không gian
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl text-ink">
              Sản phẩm đồng bộ phong cách
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {product.coordinatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isWishlisted={wishlist?.some((w) => w.productId === p.id)}
                onToggleWishlist={(id) => toggleWishlistMut.mutate(id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
