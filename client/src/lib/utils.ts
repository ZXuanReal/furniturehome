import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatVND(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  return `${num.toLocaleString('vi-VN')} ₫`;
}

export function formatDate(dateStr: string | null | undefined, includeTime = false): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function resolveImageUrl(url?: string | null): string {
  if (!url) {
    return 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80';
  }
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/uploads/')) {
    return url;
  }
  return url;
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; badgeClass: string; stepIndex: number }
> = {
  PENDING: {
    label: 'Chờ xác nhận',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    stepIndex: 0,
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    stepIndex: 1,
  },
  PROCESSING: {
    label: 'Đang chuẩn bị',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    stepIndex: 2,
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    stepIndex: 3,
  },
  COMPLETED: {
    label: 'Hoàn thành',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    stepIndex: 4,
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    stepIndex: -1,
  },
};

export const PAYMENT_STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  UNPAID: { label: 'Chưa thanh toán', badgeClass: 'bg-stone-100 text-stone-700 border-stone-200' },
  PENDING: { label: 'Chờ thanh toán', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  AWAITING_VERIFICATION: {
    label: 'Chờ đối soát MoMo',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  PAID: { label: 'Đã thanh toán', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  FAILED: { label: 'Thanh toán lỗi', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  REFUNDED: { label: 'Đã hoàn tiền', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' },
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  COD: 'Thanh toán khi nhận hàng (COD)',
  VNPAY: 'VNPay Sandbox (ATM / Thẻ / QR)',
  MOMO_QR: 'Chuyển khoản MoMo QR',
  MOCK_ONLINE: 'Thanh toán mô phỏng (cũ)',
};

export const NEXT_ORDER_STATUSES: Record<string, Array<{ value: string; label: string }>> = {
  PENDING: [
    { value: 'CONFIRMED', label: 'Xác nhận đơn' },
    { value: 'CANCELLED', label: 'Hủy đơn' },
  ],
  CONFIRMED: [
    { value: 'PROCESSING', label: 'Chuyển chuẩn bị hàng' },
    { value: 'CANCELLED', label: 'Hủy đơn' },
  ],
  PROCESSING: [
    { value: 'SHIPPING', label: 'Bàn giao vận chuyển' },
    { value: 'CANCELLED', label: 'Hủy đơn' },
  ],
  SHIPPING: [{ value: 'COMPLETED', label: 'Hoàn tất giao hàng' }],
  COMPLETED: [],
  CANCELLED: [],
};
