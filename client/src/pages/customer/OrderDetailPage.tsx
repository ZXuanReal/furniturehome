import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, CreditCard, ImagePlus, QrCode, RotateCcw, Shield, Star, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { customerAccountApi, customerOrdersApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { ErrorState, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { SeoHead } from '@/components/common/SeoHead';
import { cn, formatDate, formatVND, ORDER_STATUS_META, resolveImageUrl } from '@/lib/utils';

const TIMELINE_STEPS = [
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'CONFIRMED', label: 'Đã xác nhận' },
  { key: 'PROCESSING', label: 'Đang chuẩn bị' },
  { key: 'SHIPPING', label: 'Đang giao hàng' },
  { key: 'COMPLETED', label: 'Hoàn thành' },
];

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const { data: order, isLoading, isError, refetch } = useQuery({
    queryKey: ['order-detail', id],
    queryFn: () => customerOrdersApi.detail(id!),
    enabled: Boolean(id),
  });

  // Review Modal
  const [reviewItem, setReviewItem] = useState<{
    orderItemId: string;
    productId: string;
    productName: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewImageUrl, setReviewImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Return Modal
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState('');

  // Warranty Modal
  const [warrantyItemId, setWarrantyItemId] = useState<string | null>(null);
  const [warrantyReason, setWarrantyReason] = useState('');
  const [momoModalOpen, setMomoModalOpen] = useState(false);

  const retryVNPayMut = useMutation({
    mutationFn: () => customerOrdersApi.createVNPayUrl(order!.id),
    onSuccess: ({ paymentUrl }) => {
      window.location.href = paymentUrl;
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Không thể tạo liên kết VNPay')),
  });

  const confirmMoMoSentMut = useMutation({
    mutationFn: () =>
      customerOrdersApi.confirmMoMoSent(order!.id, `FURNIHOME ${order!.orderCode}`),
    onSuccess: () => {
      setMomoModalOpen(false);
      void qc.invalidateQueries({ queryKey: ['order-detail', id] });
      toast.success('Đã gửi thông báo chuyển khoản — chờ nhân viên đối soát.');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const cancelMut = useMutation({
    mutationFn: () => customerOrdersApi.cancel(id!, 'Khách hàng chủ động hủy đơn'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['order-detail', id] });
      void qc.invalidateQueries({ queryKey: ['my-orders'] });
      toast.success('Đã hủy đơn hàng và hoàn tồn kho');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const submitReviewMut = useMutation({
    mutationFn: () =>
      customerOrdersApi.submitReview({
        orderItemId: reviewItem!.orderItemId,
        productId: reviewItem!.productId,
        rating,
        comment,
        imageUrl: reviewImageUrl ?? undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['order-detail', id] });
      setReviewItem(null);
      setComment('');
      setReviewImageUrl(null);
      toast.success('Cảm ơn bạn đã gửi đánh giá!');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const handleReviewImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await customerOrdersApi.uploadImage(file);
      setReviewImageUrl(res.imageUrl);
      toast.success('Đã tải ảnh đánh giá');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Không thể tải ảnh lên'));
    } finally {
      setUploadingImage(false);
    }
  };

  const returnMut = useMutation({
    mutationFn: () =>
      customerAccountApi.createReturn({ orderId: order!.id, reason: returnReason }),
    onSuccess: () => {
      setReturnOpen(false);
      setReturnReason('');
      toast.success('Đã gửi yêu cầu đổi trả');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  const warrantyMut = useMutation({
    mutationFn: () =>
      customerAccountApi.createWarranty({
        orderItemId: warrantyItemId!,
        reason: warrantyReason,
      }),
    onSuccess: () => {
      setWarrantyItemId(null);
      setWarrantyReason('');
      toast.success('Đã gửi yêu cầu bảo hành');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  }

  const currentStep = ORDER_STATUS_META[order.orderStatus]?.stepIndex ?? 0;
  const canCancel =
    order.orderStatus === 'PENDING' || order.orderStatus === 'CONFIRMED';
  const isCompleted = order.orderStatus === 'COMPLETED';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <SeoHead
        title={`Đơn hàng ${order.orderCode} — FurniHome`}
        description="Theo dõi chi tiết và trạng thái đơn hàng tại FurniHome."
        noindex
      />
      <div>
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-xs text-brown hover:text-ink mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách đơn hàng
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl text-ink">Đơn hàng {order.orderCode}</h1>
            <p className="text-xs text-muted mt-1">
              Đặt lúc {formatDate(order.createdAt, true)} · Phương thức: {order.paymentMethod}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.orderStatus} type="order" />
            <StatusBadge status={order.paymentStatus} type="payment" />
          </div>
        </div>
      </div>

      {/* 5-Step Visual Timeline */}
      <div className="rounded-3xl border border-beige bg-white p-6 shadow-card">
        {order.orderStatus === 'CANCELLED' ? (
          <div className="flex items-center gap-3 text-rose-700">
            <XCircle className="h-6 w-6" />
            <div>
              <p className="font-semibold">Đơn hàng đã bị hủy</p>
              <p className="text-xs text-muted">Tồn kho đã được hoàn lại hệ thống.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {TIMELINE_STEPS.map((st, idx) => {
              const reached = idx <= currentStep;
              return (
                <div key={st.key} className="text-center space-y-2">
                  <div
                    className={cn(
                      'mx-auto flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition',
                      reached
                        ? 'border-olive bg-olive text-white'
                        : 'border-beige bg-ivory text-muted'
                    )}
                  >
                    {reached ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <p
                    className={cn(
                      'text-[11px] sm:text-xs font-medium',
                      reached ? 'text-ink' : 'text-muted'
                    )}
                  >
                    {st.label}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Items & Shipping */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-8 rounded-3xl border border-beige bg-white p-6 shadow-card space-y-4">
          <h2 className="font-serif text-xl text-ink">Sản phẩm đã đặt</h2>
          <div className="space-y-4">
            {(order.items ?? []).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-beige/70 pb-4 last:border-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.productName}
                    className="h-16 w-16 rounded-xl object-cover border border-beige"
                  />
                  <div>
                    <p className="font-medium text-ink text-sm">{item.productName}</p>
                    <p className="text-xs text-muted">
                      SKU: {item.sku} · {item.variantDescription}
                    </p>
                    <p className="text-xs text-ink mt-0.5 tabular-nums">
                      {formatVND(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <div className="text-right space-y-2">
                  <p className="font-semibold text-ink tabular-nums">
                    {formatVND(item.subtotal)}
                  </p>
                  {isCompleted && (
                    <div className="flex gap-2 justify-end">
                      {!item.review ? (
                        <button
                          onClick={() =>
                            setReviewItem({
                              orderItemId: item.id,
                              productId: item.productId || item.variantId || '1',
                              productName: item.productName,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-[#F7F1E4] border border-[#E4D3B3] px-3 py-1 text-[11px] font-medium text-[#7D5A2B] hover:bg-[#EFE5D1]"
                        >
                          <Star className="h-3 w-3" /> Đánh giá
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-medium text-emerald-700">
                          Đã đánh giá {item.review.rating}★
                        </span>
                      )}
                      <button
                        onClick={() => setWarrantyItemId(item.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-wood/30 px-3 py-1 text-[11px] font-medium text-brown hover:bg-beige/40"
                      >
                        <Shield className="h-3 w-3" /> Bảo hành
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-4 space-y-4">
          <div className="rounded-3xl border border-beige bg-white p-6 shadow-card space-y-3 text-sm">
            <h3 className="font-serif text-lg text-ink">Thông tin nhận hàng</h3>
            <p className="font-medium text-ink">{order.shippingRecipient}</p>
            <p className="text-xs text-muted">{order.shippingPhone}</p>
            <p className="text-xs text-muted">{order.shippingAddress}</p>
            {order.note && (
              <p className="text-xs italic text-brown">Ghi chú: {order.note}</p>
            )}
          </div>

          <div className="rounded-3xl border border-beige bg-white p-6 shadow-card space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Tạm tính</span>
              <span className="tabular-nums">{formatVND(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Phí giao hàng</span>
              <span className="tabular-nums">{formatVND(order.shippingFee)}</span>
            </div>
            {Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-[#2F4432]">
                <span>Giảm giá</span>
                <span className="tabular-nums">-{formatVND(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-beige pt-2 font-bold text-base">
              <span>Tổng cộng</span>
              <span className="tabular-nums">{formatVND(order.totalAmount)}</span>
            </div>

            <div className="pt-3 space-y-2">
              {order.orderStatus !== 'CANCELLED' &&
                (order.paymentStatus === 'PENDING' || order.paymentStatus === 'FAILED') && (
                  <>
                    <Button
                      size="sm"
                      className="w-full"
                      loading={retryVNPayMut.isPending}
                      onClick={() => retryVNPayMut.mutate()}
                    >
                      <CreditCard className="h-3.5 w-3.5" /> Thanh toán qua VNPay
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => setMomoModalOpen(true)}
                    >
                      <QrCode className="h-3.5 w-3.5" /> Xem mã QR MoMo
                    </Button>
                  </>
                )}
              {canCancel && (
                <Button
                  variant="danger"
                  size="sm"
                  className="w-full"
                  loading={cancelMut.isPending}
                  onClick={() => cancelMut.mutate()}
                >
                  Hủy đơn hàng
                </Button>
              )}
              {isCompleted && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setReturnOpen(true)}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Yêu cầu đổi trả
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Status History Log */}
      {order.statusHistory && order.statusHistory.length > 0 && (
        <div className="rounded-3xl border border-beige bg-white p-6 shadow-card">
          <h3 className="font-serif text-lg text-ink mb-4">Lịch sử xử lý đơn hàng</h3>
          <div className="space-y-3">
            {order.statusHistory.map((h) => (
              <div key={h.id} className="flex items-start gap-3 text-xs">
                <span className="w-36 shrink-0 text-muted">{formatDate(h.createdAt, true)}</span>
                <StatusBadge status={h.newStatus} type="order" />
                <span className="text-ink">{h.note || 'Cập nhật trạng thái'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal
        open={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        title={`Đánh giá: ${reviewItem?.productName ?? ''}`}
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} type="button" onClick={() => setRating(s)}>
                <Star
                  className={cn(
                    'h-7 w-7',
                    s <= rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                  )}
                />
              </button>
            ))}
          </div>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Chia sẻ cảm nhận thực tế về chất liệu, màu sắc và kích thước..."
            className="w-full rounded-xl border border-wood/30 p-3 text-sm"
          />
          <div className="space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-wood/40 bg-ivory px-4 py-2 text-xs font-medium text-brown hover:bg-beige/40">
              <ImagePlus className="h-4 w-4" />
              {uploadingImage ? 'Đang tải ảnh...' : 'Thêm ảnh thực tế (tùy chọn)'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingImage}
                onChange={(e) => void handleReviewImageUpload(e)}
              />
            </label>
            {reviewImageUrl && (
              <div className="relative inline-block">
                <img
                  src={resolveImageUrl(reviewImageUrl)}
                  alt="Ảnh xem trước"
                  className="h-24 w-24 rounded-xl object-cover border border-beige"
                />
                <button
                  type="button"
                  onClick={() => setReviewImageUrl(null)}
                  className="absolute -right-2 -top-2 rounded-full bg-rose-600 p-1 text-white shadow"
                  title="Xóa ảnh"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
          <Button
            className="w-full"
            disabled={uploadingImage}
            loading={submitReviewMut.isPending}
            onClick={() => submitReviewMut.mutate()}
          >
            Gửi đánh giá
          </Button>
        </div>
      </Modal>

      <Modal
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        title="Gửi yêu cầu đổi trả"
      >
        <div className="space-y-4">
          <textarea
            rows={4}
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
            placeholder="Mô tả lý do đổi trả sản phẩm..."
            className="w-full rounded-xl border border-wood/30 p-3 text-sm"
          />
          <Button
            className="w-full"
            loading={returnMut.isPending}
            onClick={() => returnMut.mutate()}
          >
            Gửi yêu cầu đổi trả
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(warrantyItemId)}
        onClose={() => setWarrantyItemId(null)}
        title="Yêu cầu bảo hành sản phẩm"
      >
        <div className="space-y-4">
          <textarea
            rows={4}
            value={warrantyReason}
            onChange={(e) => setWarrantyReason(e.target.value)}
            placeholder="Mô tả vấn đề kỹ thuật cần bảo hành..."
            className="w-full rounded-xl border border-wood/30 p-3 text-sm"
          />
          <Button
            className="w-full"
            loading={warrantyMut.isPending}
            onClick={() => warrantyMut.mutate()}
          >
            Gửi yêu cầu bảo hành
          </Button>
        </div>
      </Modal>
      <Modal
        open={momoModalOpen}
        onClose={() => setMomoModalOpen(false)}
        title="Thanh toán chuyển khoản MoMo QR"
      >
        <div className="text-center space-y-4">
          <img
            src="/images/momo-qr.jpg"
            alt="Mã QR MoMo FurniHome"
            className="mx-auto w-56 rounded-2xl border border-beige"
          />
          <div>
            <p className="text-sm font-bold text-ink">PHAM NGOC CHAN VU</p>
            <p className="text-xl font-bold text-olive tabular-nums">
              {formatVND(order.totalAmount)}
            </p>
            <p className="text-xs font-mono text-brown mt-1">
              Nội dung: FURNIHOME {order.orderCode}
            </p>
          </div>
          <Button
            className="w-full"
            loading={confirmMoMoSentMut.isPending}
            onClick={() => confirmMoMoSentMut.mutate()}
          >
            Tôi đã chuyển khoản
          </Button>
        </div>
      </Modal>
    </div>
  );
};
