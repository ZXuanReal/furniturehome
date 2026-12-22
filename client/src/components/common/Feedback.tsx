import React from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { cn, ORDER_STATUS_META, PAYMENT_STATUS_META } from '@/lib/utils';
import { Button } from './Button';

export const StatusBadge: React.FC<{
  status: string;
  type?: 'order' | 'payment' | 'stock' | 'generic';
}> = ({ status, type = 'order' }) => {
  if (type === 'order') {
    const meta = ORDER_STATUS_META[status] ?? {
      label: status,
      badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
    };
    return (
      <span
        className={cn(
          'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
          meta.badgeClass
        )}
      >
        {meta.label}
      </span>
    );
  }

  if (type === 'payment') {
    const meta = PAYMENT_STATUS_META[status] ?? {
      label: status,
      badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
    };
    return (
      <span
        className={cn(
          'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
          meta.badgeClass
        )}
      >
        {meta.label}
      </span>
    );
  }

  if (type === 'stock') {
    const map: Record<string, { label: string; cls: string }> = {
      IN_STOCK: { label: 'Còn hàng', cls: 'bg-[#EDF2EC] text-[#2F4432] border-[#C8D6C6]' },
      LOW_STOCK: { label: 'Sắp hết', cls: 'bg-[#F7F1E4] text-[#7D5A2B] border-[#E4D3B3]' },
      OUT_OF_STOCK: { label: 'Hết hàng', cls: 'bg-[#FBF1EE] text-[#943B2E] border-[#E6C5BC]' },
    };
    const meta = map[status] ?? { label: status, cls: 'bg-stone-100 text-stone-700 border-stone-200' };
    return (
      <span className={cn('inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium', meta.cls)}>
        {meta.label}
      </span>
    );
  }

  const genericMap: Record<string, string> = {
    ACTIVE: 'bg-[#EDF2EC] text-[#2F4432] border-[#C8D6C6]',
    VISIBLE: 'bg-[#EDF2EC] text-[#2F4432] border-[#C8D6C6]',
    APPROVED: 'bg-[#EDF2EC] text-[#2F4432] border-[#C8D6C6]',
    RESOLVED: 'bg-[#EDF2EC] text-[#2F4432] border-[#C8D6C6]',
    COMPLETED: 'bg-[#EDF2EC] text-[#2F4432] border-[#C8D6C6]',
    OPEN: 'bg-[#EEF1F3] text-[#3B4F5C] border-[#CED8DE]',
    PENDING: 'bg-[#F7F1E4] text-[#7D5A2B] border-[#E4D3B3]',
    REVIEWING: 'bg-[#F2EDE6] text-[#5F4D3D] border-[#D9CCB9]',
    IN_PROGRESS: 'bg-[#F2EDE6] text-[#5F4D3D] border-[#D9CCB9]',
    INACTIVE: 'bg-stone-100 text-stone-600 border-stone-200',
    HIDDEN: 'bg-stone-100 text-stone-600 border-stone-200',
    LOCKED: 'bg-[#FBF1EE] text-[#943B2E] border-[#E6C5BC]',
    REJECTED: 'bg-[#FBF1EE] text-[#943B2E] border-[#E6C5BC]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
        genericMap[status] ?? 'bg-stone-100 text-stone-700 border-stone-200'
      )}
    >
      {status}
    </span>
  );
};

export const Pagination: React.FC<{
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}> = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 pt-6">
      <button
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-wood/30 bg-white text-ink hover:bg-beige/40 disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={cn(
            'h-9 min-w-[36px] rounded-full px-3 text-sm font-medium transition',
            p === page
              ? 'bg-olive text-white'
              : 'border border-wood/20 bg-white text-ink hover:bg-beige/50'
          )}
        >
          {p}
        </button>
      ))}
      <button
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-wood/30 bg-white text-ink hover:bg-beige/40 disabled:opacity-40"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-wood/30 bg-white/60 py-14 px-6 text-center">
    <div className="mb-3 rounded-full bg-beige/60 p-3.5 text-brown">
      <Inbox className="h-6 w-6" />
    </div>
    <h4 className="text-base font-semibold text-ink">{title}</h4>
    {description && <p className="mt-1 max-w-md text-sm text-muted">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{
  message?: string;
  onRetry?: () => void;
}> = ({ message = 'Không thể tải dữ liệu. Vui lòng thử lại.', onRetry }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6C5BC] bg-[#FBF1EE] py-12 px-6 text-center">
    <AlertCircle className="h-8 w-8 text-[#943B2E] mb-2" />
    <p className="text-sm font-medium text-[#943B2E]">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Thử lại
      </Button>
    )}
  </div>
);

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 8 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="animate-pulse rounded-2xl bg-white p-3 border border-beige/60">
        <div className="aspect-square rounded-xl bg-beige/50 mb-3" />
        <div className="h-3 w-1/3 rounded bg-beige/60 mb-2" />
        <div className="h-4 w-3/4 rounded bg-beige/70 mb-2" />
        <div className="h-4 w-1/2 rounded bg-beige/50" />
      </div>
    ))}
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="space-y-3 rounded-2xl bg-white p-6 border border-stone-200">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-10 animate-pulse rounded-xl bg-stone-100" />
    ))}
  </div>
);
