import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Ruler, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { catalogApi, productsApi, wishlistApi } from '@/features/api';
import { ProductCard } from '@/components/product/ProductCard';
import { ErrorState, ProductGridSkeleton } from '@/components/common/Feedback';
import { SeoHead } from '@/components/common/SeoHead';
import { formatVND, resolveImageUrl } from '@/lib/utils';

export const HomePage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const qc = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: catalogApi.getSettings,
  });

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: catalogApi.getCategories,
  });

  const { data: styles } = useQuery({
    queryKey: ['styles'],
    queryFn: catalogApi.getStyles,
  });

  const {
    data: featuredRes,
    isLoading: loadingFeatured,
    isError: errorFeatured,
    refetch: refetchFeatured,
  } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => productsApi.list({ featured: true, limit: 8 }),
  });

  const { data: bestSellerRes } = useQuery({
    queryKey: ['products', 'bestseller'],
    queryFn: () => productsApi.list({ sort: 'best_seller', limit: 4 }),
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
      toast.success('Đã cập nhật danh sách yêu thích');
    },
    onError: () => toast.info('Vui lòng đăng nhập để lưu sản phẩm yêu thích'),
  });

  const rootCategories = catData?.tree ?? [];
  const featuredProducts = featuredRes?.items ?? [];
  const bestSellers = bestSellerRes?.items ?? [];
  const wishlistedIds = new Set(wishlist?.map((w) => w.productId) ?? []);

  return (
    <div>
      <SeoHead
        title="FurniHome — Nội thất tinh tế cho không gian sống"
        description={
          settings?.heroSubtitle ||
          'FurniHome — Nội thất Scandinavian & Japandi gỗ tự nhiên bền vững. Lọc kích thước R×S×C, đo phòng chừa lối đi 60cm, so sánh cùng loại và tư vấn AI.'
        }
        image={settings?.heroImageUrl ? resolveImageUrl(settings.heroImageUrl) : undefined}
        type="website"
      />
      {/* 1. Editorial Hero Banner */}
      <section className="relative overflow-hidden border-b border-beige bg-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12 gap-8 px-4 py-12 sm:px-6 lg:px-8 lg:py-20 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-wood/40 bg-white/80 px-4 py-1.5 text-xs uppercase tracking-widest text-brown">
              <Sparkles className="h-3.5 w-3.5 text-wood" /> Thiết kế cho không gian sống
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-ink leading-[1.1] tracking-tight">
              {settings?.heroTitle || 'Nội thất tinh tế cho không gian sống.'}
            </h1>
            <p className="max-w-lg text-base text-muted leading-relaxed">
              {settings?.heroSubtitle ||
                'Những thiết kế Scandinavian & Japandi chế tác từ gỗ tự nhiên bền vững, vừa vặn cho từng góc nhỏ trong tổ ấm của bạn.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-full bg-olive px-7 py-3.5 text-sm font-medium text-white shadow-sm hover:bg-olive/90 transition"
              >
                Khám phá bộ sưu tập <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products?category=phong-khach"
                className="inline-flex items-center gap-2 rounded-full border border-wood/40 bg-white px-6 py-3.5 text-sm font-medium text-ink hover:bg-beige/50 transition"
              >
                Xem theo căn phòng
              </Link>
            </div>

            {/* Hero Mini Featured Cards (inspired by Screenshot 094539) */}
            {featuredProducts.length > 0 && (
              <div className="pt-6">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-brown mb-3">
                  Gợi ý tiêu biểu
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {featuredProducts.slice(0, 3).map((p) => {
                    const img = p.images?.[0]?.imageUrl;
                    return (
                      <Link
                        key={p.id}
                        to={`/products/${p.slug}`}
                        className="group rounded-2xl bg-white p-2.5 border border-beige hover:shadow-soft transition"
                      >
                        <div className="aspect-square overflow-hidden rounded-xl bg-ivory mb-2">
                          <img
                            src={resolveImageUrl(img)}
                            alt={p.name}
                            className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        </div>
                        <p className="truncate text-xs font-medium text-ink">{p.name}</p>
                        <p className="text-[11px] font-semibold text-brown tabular-nums">
                          {formatVND(p.minPrice)}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] lg:aspect-[5/5] overflow-hidden rounded-3xl shadow-soft border border-beige">
              <img
                src={resolveImageUrl(settings?.heroImageUrl)}
                alt="FurniHome Living Space"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Room Bento Grid (inspired by Screenshot 103429) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs uppercase tracking-widest text-brown mb-2">Không gian sống</p>
          <h2 className="font-serif text-3xl sm:text-4xl text-ink">Mua sắm theo từng căn phòng</h2>
          <p className="mt-2 text-sm text-muted">
            Chọn không gian bạn muốn hoàn thiện để khám phá sản phẩm đồng bộ kích thước và phong cách.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {rootCategories.slice(0, 4).map((cat, idx) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.slug}`}
              className={
                idx === 0
                  ? 'group relative md:col-span-6 md:row-span-2 min-h-[320px] md:min-h-[440px] overflow-hidden rounded-3xl border border-beige'
                  : idx === 3
                  ? 'group relative md:col-span-6 min-h-[210px] overflow-hidden rounded-3xl border border-beige'
                  : 'group relative md:col-span-3 min-h-[210px] overflow-hidden rounded-3xl border border-beige'
              }
            >
              <img
                src={resolveImageUrl(cat.image)}
                alt={cat.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-medium text-ink shadow-sm backdrop-blur">
                <span>{cat.name}</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs uppercase tracking-widest text-brown mb-1">Lựa chọn hàng đầu</p>
            <h2 className="font-serif text-3xl text-ink">Sản phẩm nổi bật</h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-olive hover:text-brown"
          >
            Xem tất cả sản phẩm <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingFeatured ? (
          <ProductGridSkeleton count={8} />
        ) : errorFeatured ? (
          <ErrorState onRetry={() => void refetchFeatured()} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistedIds.has(product.id)}
                onToggleWishlist={(id) => toggleWishlistMut.mutate(id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Styles / Collections */}
      {styles && styles.length > 0 && (
        <section className="bg-beige/45 border-y border-beige my-10 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <p className="text-xs uppercase tracking-widest text-brown mb-1">Bộ sưu tập</p>
              <h2 className="font-serif text-3xl text-ink">Định hình theo phong cách nội thất</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {styles.map((style) => (
                <Link
                  key={style.id}
                  to={`/products?style=${style.slug}`}
                  className="group overflow-hidden rounded-2xl bg-white border border-beige shadow-card transition hover:shadow-soft"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-ivory">
                    <img
                      src={resolveImageUrl(style.image)}
                      alt={style.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-serif text-xl text-ink">{style.name}</h3>
                    <p className="mt-1 text-xs text-muted line-clamp-2">{style.description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Best Sellers & Value Props */}
      {bestSellers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-widest text-brown mb-1">Được yêu thích</p>
            <h2 className="font-serif text-3xl text-ink">Sản phẩm bán chạy</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestSellers.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistedIds.has(product.id)}
                onToggleWishlist={(id) => toggleWishlistMut.mutate(id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* 6. Why FurniHome */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Ruler,
              title: 'Đo lường vừa không gian',
              desc: 'Lọc trực tiếp theo kích thước D×R×C và kiểm tra độ vừa căn phòng ngay trên trang chi tiết.',
            },
            {
              icon: CheckCircle2,
              title: 'Gỗ tự nhiên chuẩn FSC',
              desc: 'Chất liệu sồi, óc chó, tần bì chọn lọc cùng vải bouclé, linen thân thiện với gia đình.',
            },
            {
              icon: Truck,
              title: 'Giao lắp tận phòng',
              desc: 'Đội ngũ kỹ thuật vận chuyển và lắp đặt hoàn thiện tại nhà, dọn sạch bao bì.',
            },
            {
              icon: ShieldCheck,
              title: 'Bảo hành tới 36 tháng',
              desc: 'Cam kết đồng hành bảo hành kết cấu khung và hậu mãi minh bạch trực tuyến.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-beige bg-white p-6 space-y-2.5"
            >
              <div className="inline-flex rounded-xl bg-beige/60 p-2.5 text-olive">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
