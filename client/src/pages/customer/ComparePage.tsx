import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useCompare } from '@/contexts/CompareContext';
import { productsApi } from '@/features/api';
import { EmptyState, TableSkeleton } from '@/components/common/Feedback';
import { cn, formatVND, resolveImageUrl } from '@/lib/utils';

export const ComparePage: React.FC = () => {
  const { items, removeCompare, clearCompare } = useCompare();
  const ids = items.map((i) => i.id);

  const { data: products, isLoading } = useQuery({
    queryKey: ['compare-products', ids],
    queryFn: () => productsApi.compare(ids),
    enabled: ids.length > 0,
  });

  if (ids.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-14">
        <EmptyState
          title="Chưa có sản phẩm nào trong bảng so sánh"
          description="Hãy chọn biểu tượng Cân so sánh trên thẻ sản phẩm (tối đa 3 sản phẩm) để đối chiếu kích thước, chất liệu và giá."
          action={
            <Link
              to="/products"
              className="rounded-full bg-olive px-6 py-2.5 text-sm font-medium text-white"
            >
              Khám phá sản phẩm
            </Link>
          }
        />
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-brown hover:text-ink mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách sản phẩm
          </Link>
          <h1 className="font-serif text-3xl text-ink">So sánh thông số sản phẩm</h1>
        </div>
        <button
          onClick={clearCompare}
          className="text-xs font-medium text-rose-600 hover:underline"
        >
          Xóa toàn bộ bảng so sánh
        </button>
      </div>

      {isLoading ? (
        <TableSkeleton rows={8} />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-beige bg-white shadow-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-beige bg-ivory/70">
                <th className="w-48 p-5 text-left text-xs font-semibold uppercase tracking-wider text-brown">
                  Tiêu chí đối chiếu
                </th>
                {(products ?? []).map((p) => (
                  <th key={p.id} className="p-5 text-left align-top">
                    <div className="relative rounded-2xl border border-beige bg-white p-3">
                      <button
                        onClick={() => removeCompare(p.id)}
                        className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-muted hover:text-rose-600 shadow-xs"
                        title="Bỏ khỏi so sánh"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
                ))}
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
                    {values.map((val, idx) => (
                      <td key={idx} className="p-4 text-ink font-medium tabular-nums">
                        {val}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
