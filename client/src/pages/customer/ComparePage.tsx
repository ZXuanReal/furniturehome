import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import { useCompare } from '@/contexts/CompareContext';
import { productsApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { analyzeComparedProducts } from '@/lib/compareUtils';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/common/Feedback';
import { SeoHead } from '@/components/common/SeoHead';
import { cn, formatVND, resolveImageUrl } from '@/lib/utils';

export const ComparePage: React.FC = () => {
  const { items, activeGroupLabel, removeCompare, clearCompare } = useCompare();
  const ids = items.map((i) => i.id);

  const {
    data: products,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['compare-products', ids],
    queryFn: () => productsApi.compare(ids),
    enabled: ids.length >= 2,
  });

  const analysis = useMemo(
    () => (products && products.length >= 2 ? analyzeComparedProducts(products) : null),
    [products]
  );

  const compareSeoTitle = activeGroupLabel
    ? `So sánh ${activeGroupLabel} (${items.length}/3) — FurniHome`
    : 'So sánh sản phẩm nội thất cùng loại — FurniHome';
  const compareSeoDesc =
    'Đối chiếu 2–3 sản phẩm nội thất cùng loại theo giá bán, đánh giá, kích thước R×S×C, chất liệu, bảo hành và nhận gợi ý mẫu tối ưu nhất tại FurniHome.';

  if (ids.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-14">
        <SeoHead title={compareSeoTitle} description={compareSeoDesc} type="website" />
        <EmptyState
          title="Chưa có sản phẩm nào trong bảng so sánh"
          description="Hãy chọn biểu tượng Cân so sánh trên thẻ sản phẩm (từ 2 đến 3 sản phẩm cùng loại, ví dụ bàn với bàn hoặc ghế với ghế) để đối chiếu thông số và nhận gợi ý tối ưu."
          action={
            <Link
              to="/products"
              className="rounded-full bg-olive px-6 py-2.5 text-sm font-medium text-white hover:bg-olive/90 transition"
            >
              Khám phá sản phẩm
            </Link>
          }
        />
      </div>
    );
  }

  if (ids.length === 1) {
    const onlyItem = items[0];
    const browseUrl = onlyItem.categorySlug
      ? `/products?category=${encodeURIComponent(onlyItem.categorySlug)}`
      : '/products';

    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <SeoHead title={compareSeoTitle} description={compareSeoDesc} type="website" />
        <div className="mb-6">
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brown hover:text-ink mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách sản phẩm
          </Link>
          <h1 className="font-serif text-3xl text-ink">So sánh thông số sản phẩm</h1>
        </div>

        <div className="rounded-3xl border border-beige bg-white p-6 sm:p-8 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-beige/70 pb-5 mb-6">
            <div>
              <span className="inline-flex items-center rounded-full border border-[#E4D3B3] bg-[#F7F1E4] px-3 py-1 text-[11px] font-medium text-[#7D5A2B] mb-2">
                Cần chọn thêm sản phẩm cùng loại
              </span>
              <h2 className="font-serif text-xl text-ink">
                Bạn đã chọn 1/3 sản phẩm{activeGroupLabel ? ` thuộc nhóm "${activeGroupLabel}"` : ''}
              </h2>
              <p className="mt-1 text-sm text-muted">
                Tính năng hỗ trợ so sánh từ <strong>2 đến 3 sản phẩm cùng loại</strong>. Hãy thêm ít nhất 1 sản phẩm{' '}
                {activeGroupLabel ? `${activeGroupLabel.toLowerCase()} ` : ''}nữa để mở bảng đối chiếu và kết luận tối ưu.
              </p>
            </div>
            <button
              onClick={clearCompare}
              className="self-start text-xs font-medium text-[#943B2E] hover:underline shrink-0"
            >
              Xóa lựa chọn
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative flex items-center gap-4 rounded-2xl border border-beige bg-ivory/60 p-4">
              <button
                onClick={() => removeCompare(onlyItem.id)}
                className="absolute top-3 right-3 rounded-full bg-white p-1.5 text-muted hover:text-[#943B2E] border border-beige/80"
                title="Bỏ khỏi so sánh"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <img
                src={resolveImageUrl(onlyItem.imageUrl)}
                alt={onlyItem.name}
                className="h-20 w-24 rounded-xl object-cover shrink-0 border border-beige"
              />
              <div className="min-w-0 pr-6">
                <p className="text-[11px] uppercase tracking-wider text-brown mb-0.5">
                  {activeGroupLabel || onlyItem.categoryName || 'Nội thất'}
                </p>
                <Link
                  to={`/products/${onlyItem.slug}`}
                  className="text-sm font-medium text-ink hover:text-brown line-clamp-2"
                >
                  {onlyItem.name}
                </Link>
                <p className="mt-1 text-sm font-semibold text-olive tabular-nums">
                  {formatVND(onlyItem.minPrice)}
                </p>
              </div>
            </div>

            <Link
              to={browseUrl}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-wood/40 bg-ivory/30 p-6 text-center transition hover:border-olive hover:bg-ivory/70"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-olive/10 text-olive">
                <Plus className="h-5 w-5" />
              </span>
              <span className="text-sm font-medium text-ink">
                Chọn thêm sản phẩm {activeGroupLabel ? `${activeGroupLabel.toLowerCase()} ` : ''}cùng loại
              </span>
              <span className="text-xs text-muted">So sánh tối đa 3 sản phẩm cùng lúc</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const rows: Array<{
    label: string;
    getValue: (p: NonNullable<typeof products>[number]) => string;
  }> = [
    {
      label: 'Giá khởi điểm',
      getValue: (p) => formatVND(p.minPrice),
    },
    {
      label: 'Đánh giá khách hàng',
      getValue: (p) =>
        (p.reviewCount ?? 0) > 0
          ? `${p.avgRating} ★ (${p.reviewCount} đánh giá)`
          : 'Chưa có đánh giá',
    },
    {
      label: 'Danh mục',
      getValue: (p) => p.category?.name || '—',
    },
    {
      label: 'Thương hiệu',
      getValue: (p) => p.brand?.name || 'FurniHome',
    },
    {
      label: 'Phong cách',
      getValue: (p) => p.styles?.map((s) => s.name).join(', ') || '—',
    },
    {
      label: 'Chất liệu phổ biến',
      getValue: (p) =>
        Array.from(new Set(p.variants?.map((v) => v.material).filter(Boolean))).join(', ') || '—',
    },
    {
      label: 'Màu sắc sẵn có',
      getValue: (p) =>
        Array.from(new Set(p.variants?.map((v) => v.color).filter(Boolean))).join(', ') || '—',
    },
    {
      label: 'Kích thước (R×S×C)',
      getValue: (p) => {
        const v = p.variants?.[0];
        if (!v) return '—';
        return `${v.widthCm ?? '—'} × ${v.depthCm ?? '—'} × ${v.heightCm ?? '—'} cm`;
      },
    },
    {
      label: 'Thời gian bảo hành',
      getValue: (p) => `${p.warrantyMonths} tháng`,
    },
    {
      label: 'Tồn kho tổng',
      getValue: (p) => `${p.totalStock ?? 0} sản phẩm`,
    },
  ];

  const optimalId = analysis?.bestProduct.id;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <SeoHead title={compareSeoTitle} description={compareSeoDesc} type="website" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brown hover:text-ink mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách sản phẩm
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl text-ink">So sánh thông số sản phẩm</h1>
            {(analysis?.groupLabel || activeGroupLabel) && (
              <span className="rounded-full border border-beige bg-ivory px-3 py-1 text-xs font-medium text-brown">
                Nhóm: {analysis?.groupLabel || activeGroupLabel} ({items.length}/3)
              </span>
            )}
          </div>
        </div>
        <button
          onClick={clearCompare}
          className="text-xs font-medium text-[#943B2E] hover:underline"
        >
          Xóa toàn bộ bảng so sánh
        </button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={9} />
      ) : isError ? (
        <ErrorState
          message={getApiErrorMessage(error, 'Không thể tải dữ liệu so sánh sản phẩm.')}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-3xl border border-beige bg-white shadow-card">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-beige bg-ivory/70">
                  <th className="w-48 p-5 text-left text-xs font-semibold uppercase tracking-wider text-brown">
                    Tiêu chí đối chiếu
                  </th>
                  {(products ?? []).map((p) => {
                    const isOptimal = optimalId === p.id;
                    return (
                      <th
                        key={p.id}
                        className={cn(
                          'p-5 text-left align-top',
                          isOptimal && 'bg-[#EDF2EC]/50'
                        )}
                      >
                        <div
                          className={cn(
                            'relative rounded-2xl border bg-white p-3',
                            isOptimal ? 'border-olive/50 ring-1 ring-olive/20' : 'border-beige'
                          )}
                        >
                          <button
                            onClick={() => removeCompare(p.id)}
                            className="absolute top-2 right-2 rounded-full bg-white/95 p-1.5 text-muted hover:text-[#943B2E] shadow-xs border border-beige/70"
                            title="Bỏ khỏi so sánh"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          {isOptimal && (
                            <span className="mb-2 inline-flex items-center gap-1 rounded-full border border-[#C8D6C6] bg-[#EDF2EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F4432]">
                              <Award className="h-3 w-3" /> Lựa chọn tối ưu
                            </span>
                          )}
                          <Link to={`/products/${p.slug}`}>
                            <img
                              src={resolveImageUrl(p.images?.[0]?.imageUrl)}
                              alt={p.name}
                              className="aspect-[4/3] w-full rounded-xl object-cover mb-3"
                            />
                            <p className="font-medium text-ink hover:text-brown line-clamp-2">
                              {p.name}
                            </p>
                          </Link>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const values = (products ?? []).map((p) => row.getValue(p));
                  const isDifferent = new Set(values).size > 1;
                  return (
                    <tr
                      key={row.label}
                      className={cn(
                        'border-b border-beige/60 last:border-0',
                        isDifferent && 'bg-[#F7F1E4]/55'
                      )}
                    >
                      <td className="p-4 pl-5 font-medium text-brown">
                        {row.label}
                        {isDifferent && (
                          <span className="ml-2 rounded border border-[#E4D3B3] bg-[#F7F1E4] px-1.5 py-0.5 text-[10px] text-[#7D5A2B]">
                            Khác biệt
                          </span>
                        )}
                      </td>
                      {values.map((val, idx) => {
                        const isOptimal = optimalId === products?.[idx]?.id;
                        return (
                          <td
                            key={idx}
                            className={cn(
                              'p-4 text-ink font-medium tabular-nums',
                              isOptimal && 'bg-[#EDF2EC]/30'
                            )}
                          >
                            {val}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Kết luận & Gợi ý tối ưu */}
          {analysis && (
            <section className="space-y-6">
              <div className="rounded-3xl border border-[#C8D6C6] bg-[#EDF2EC]/75 p-6 sm:p-8 shadow-card">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-olive px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                        <Award className="h-3.5 w-3.5" /> Kết luận &amp; Gợi ý tối ưu
                      </span>
                      <span className="rounded-full border border-[#C8D6C6] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#2F4432] tabular-nums">
                        {analysis.bestScore}/100 điểm tổng hợp
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-ink">
                      Gợi ý tốt nhất: {analysis.bestProduct.name}
                    </h2>
                    <p className="text-sm leading-relaxed text-ink/85">
                      {analysis.summaryReason}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-[#2F4432]">
                      <span className="tabular-nums">
                        Giá: <strong>{formatVND(analysis.bestProduct.minPrice)}</strong>
                      </span>
                      {(analysis.bestProduct.reviewCount ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-[#B8863B] text-[#B8863B]" />
                          {analysis.bestProduct.avgRating} ({analysis.bestProduct.reviewCount} đánh giá)
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Bảo hành {analysis.bestProduct.warrantyMonths} tháng
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/products/${analysis.bestProduct.slug}`}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-olive px-6 py-3 text-sm font-medium text-white hover:bg-olive/90 transition shrink-0"
                  >
                    Xem chi tiết sản phẩm tối ưu
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div
                className={cn(
                  'grid grid-cols-1 gap-5',
                  analysis.analyses.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
                )}
              >
                {analysis.analyses.map((item) => (
                  <div
                    key={item.product.id}
                    className={cn(
                      'flex flex-col rounded-2xl border p-5 transition',
                      item.isOptimal
                        ? 'border-olive/50 bg-[#F7F9F6] shadow-soft'
                        : 'border-beige bg-white'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-brown mb-0.5">
                          Điểm nổi bật
                        </p>
                        <Link
                          to={`/products/${item.product.slug}`}
                          className="font-serif text-lg leading-snug text-ink hover:text-brown line-clamp-2"
                        >
                          {item.product.name}
                        </Link>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums',
                          item.isOptimal
                            ? 'border-[#C8D6C6] bg-[#EDF2EC] text-[#2F4432]'
                            : 'border-beige bg-ivory text-brown'
                        )}
                      >
                        {item.score}/100
                      </span>
                    </div>

                    <ul className="space-y-2.5 text-sm text-ink/90 flex-1">
                      {item.highlights.map((hl, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2
                            className={cn(
                              'h-4 w-4 shrink-0 mt-0.5',
                              item.isOptimal ? 'text-olive' : 'text-wood'
                            )}
                          />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 pt-3 border-t border-beige/70 flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink tabular-nums">
                        {formatVND(item.product.minPrice)}
                      </span>
                      <Link
                        to={`/products/${item.product.slug}`}
                        className="font-medium text-olive hover:underline"
                      >
                        Xem sản phẩm
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
