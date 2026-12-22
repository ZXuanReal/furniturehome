import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Copy, CreditCard, MapPin, QrCode, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { cartApi, customerAccountApi, customerOrdersApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/FormFields';
import { Modal } from '@/components/common/Modal';
import { EmptyState } from '@/components/common/Feedback';
import { SeoHead } from '@/components/common/SeoHead';
import { SELECTED_CART_STORAGE_KEY } from '@/pages/customer/CartPage';
import { cn, formatVND } from '@/lib/utils';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();

  const { data: cart, isLoading: loadingCart } = useQuery({
    queryKey: ['cart'],
    queryFn: cartApi.get,
  });

  const selectedItemIds = useMemo<string[] | null>(() => {
    const stateIds = (location.state as { selectedItemIds?: string[] } | null)?.selectedItemIds;
    if (Array.isArray(stateIds) && stateIds.length > 0) return stateIds;
    try {
      const raw = sessionStorage.getItem(SELECTED_CART_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : null;
    } catch {
      return null;
    }
  }, [location.state]);

  const checkoutItems = useMemo(() => {
    const allItems = cart?.items ?? [];
    if (selectedItemIds && selectedItemIds.length > 0) {
      return allItems.filter((item) => selectedItemIds.includes(item.id));
    }
    return allItems;
  }, [cart, selectedItemIds]);

  const subtotal = checkoutItems.reduce((sum, item) => sum + item.lineTotal, 0);

  const { data: addresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: customerAccountApi.listAddresses,
  });

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'STANDARD' | 'WHITE_GLOVE'>('STANDARD');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'VNPAY' | 'MOMO_QR'>('COD');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);

  // MoMo QR Modal
  const [momoOrderId, setMomoOrderId] = useState<string | null>(null);
  const [momoOrderCode, setMomoOrderCode] = useState<string>('');
  const [momoOrderTotal, setMomoOrderTotal] = useState<number>(0);

  useEffect(() => {
    if (addresses?.length && !selectedAddressId) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0];
      setSelectedAddressId(def.id);
      setRecipientName(def.recipientName);
      setPhone(def.phone);
      setFullAddress(`${def.streetAddress}, ${def.ward}, ${def.district}, ${def.province}`);
    }
  }, [addresses, selectedAddressId]);

  const validateCouponMut = useMutation({
    mutationFn: () => customerOrdersApi.validateCoupon(couponInput, subtotal),
    onSuccess: (res) => {
      setAppliedCoupon({ code: res.coupon.code, discountAmount: res.discountAmount });
      toast.success(`Áp dụng mã ${res.coupon.code}: giảm ${formatVND(res.discountAmount)}`);
    },
    onError: (err) => {
      setAppliedCoupon(null);
      toast.error(getApiErrorMessage(err));
    },
  });

  const placeOrderMut = useMutation({
    mutationFn: () =>
      customerOrdersApi.create({
        addressId: selectedAddressId || null,
        shippingRecipient: recipientName,
        shippingPhone: phone,
        shippingAddress: fullAddress,
        paymentMethod,
        couponCode: appliedCoupon?.code ?? null,
        shippingFee,
        note: note || null,
        cartItemIds:
          selectedItemIds && selectedItemIds.length > 0
            ? checkoutItems.map((i) => i.id)
            : undefined,
      }),
    onSuccess: async (order) => {
      try {
        sessionStorage.removeItem(SELECTED_CART_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      void qc.invalidateQueries({ queryKey: ['cart'] });
      void qc.invalidateQueries({ queryKey: ['my-orders'] });
      if (paymentMethod === 'VNPAY') {
        try {
          const { paymentUrl } = await customerOrdersApi.createVNPayUrl(order.id);
          window.location.href = paymentUrl;
        } catch (err) {
          toast.error(getApiErrorMessage(err, 'Không thể khởi tạo cổng thanh toán VNPay'));
          navigate(`/orders/${order.id}`);
        }
      } else if (paymentMethod === 'MOMO_QR') {
        setMomoOrderId(order.id);
        setMomoOrderCode(order.orderCode);
        setMomoOrderTotal(Number(order.totalAmount));
      } else {
        toast.success(`Đặt hàng thành công! Mã đơn: ${order.orderCode}`);
        navigate(`/orders/${order.id}`);
      }
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Đặt hàng thất bại')),
  });

  const momoConfirmMut = useMutation({
    mutationFn: () =>
      customerOrdersApi.confirmMoMoSent(momoOrderId!, `FURNIHOME ${momoOrderCode}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['my-orders'] });
      toast.success('Đã ghi nhận thông báo chuyển khoản — chờ nhân viên đối soát.');
      navigate(`/orders/${momoOrderId}`);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });

  if (!loadingCart && checkoutItems.length === 0 && !momoOrderId) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="Chưa có sản phẩm được chọn để thanh toán"
          description="Hãy quay lại giỏ hàng và tích chọn các sản phẩm bạn muốn đặt mua."
          action={
            <Button onClick={() => navigate('/cart')}>Quay lại giỏ hàng</Button>
          }
        />
      </div>
    );
  }

  const baseShipping = subtotal >= 5000000 ? 0 : 150000;
  const shippingFee = deliveryMethod === 'WHITE_GLOVE' ? baseShipping + 200000 : baseShipping;
  const discount = appliedCoupon?.discountAmount ?? 0;
  const totalAmount = Math.max(0, subtotal - discount + shippingFee);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SeoHead
        title="Thanh toán — FurniHome"
        description="Hoàn tất thông tin giao hàng và thanh toán đơn nội thất tại FurniHome."
        noindex
      />
      <h1 className="font-serif text-3xl text-ink mb-6">Thanh toán đơn hàng</h1>

      {/* 3-Step Indicator */}
      <div className="mb-8 grid grid-cols-3 gap-3 max-w-2xl">
        {[
          { num: 1, title: '1. Thông tin người nhận' },
          { num: 2, title: '2. Giao hàng & Lắp đặt' },
          { num: 3, title: '3. Thanh toán & Xác nhận' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num as 1 | 2 | 3)}
            className={cn(
              'rounded-2xl border px-3 py-2.5 text-left text-xs font-medium transition',
              step === s.num
                ? 'border-olive bg-olive text-white'
                : step > s.num
                ? 'border-[#C8D6C6] bg-[#EDF2EC] text-[#2F4432]'
                : 'border-beige bg-white text-muted'
            )}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 rounded-3xl border border-beige bg-white p-6 sm:p-8 shadow-card space-y-6">
          {step === 1 && (
            <div className="space-y-5">
              <h2 className="font-serif text-xl text-ink flex items-center gap-2">
                <MapPin className="h-5 w-5 text-olive" /> Địa chỉ nhận hàng
              </h2>

              {addresses && addresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setRecipientName(addr.recipientName);
                        setPhone(addr.phone);
                        setFullAddress(
                          `${addr.streetAddress}, ${addr.ward}, ${addr.district}, ${addr.province}`
                        );
                      }}
                      className={cn(
                        'rounded-2xl border p-3.5 text-left text-xs transition',
                        selectedAddressId === addr.id
                          ? 'border-olive bg-olive/5 ring-1 ring-olive'
                          : 'border-beige hover:border-wood'
                      )}
                    >
                      <p className="font-semibold text-ink">
                        {addr.recipientName} · {addr.phone}
                      </p>
                      <p className="mt-1 text-muted">
                        {addr.streetAddress}, {addr.ward}, {addr.district}, {addr.province}
                      </p>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Họ tên người nhận"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                />
                <Input
                  label="Số điện thoại"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0909xxxxxx"
                />
              </div>
              <Input
                label="Địa chỉ giao hàng đầy đủ"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
              />
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    if (!recipientName.trim() || !phone.trim() || !fullAddress.trim()) {
                      toast.error('Vui lòng điền đầy đủ thông tin người nhận');
                      return;
                    }
                    setStep(2);
                  }}
                >
                  Tiếp tục bước 2
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="font-serif text-xl text-ink flex items-center gap-2">
                <Truck className="h-5 w-5 text-olive" /> Phương thức vận chuyển & lắp đặt
              </h2>
              <div className="space-y-3">
                {[
                  {
                    id: 'STANDARD' as const,
                    title: 'Giao hàng & Lắp đặt tiêu chuẩn (1–3 ngày)',
                    desc: 'Miễn phí cho đơn từ 5.000.000 ₫ (dưới 5 triệu: 150.000 ₫).',
                  },
                  {
                    id: 'WHITE_GLOVE' as const,
                    title: 'Dịch vụ White-Glove (Hẹn giờ + Đặt vào vị trí + Thu dọn bao bì)',
                    desc: 'Phụ thu 200.000 ₫ cho đội ngũ kỹ thuật sắp đặt hoàn chỉnh.',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryMethod(opt.id)}
                    className={cn(
                      'w-full rounded-2xl border p-4 text-left transition',
                      deliveryMethod === opt.id
                        ? 'border-olive bg-olive/5 ring-1 ring-olive'
                        : 'border-beige hover:border-wood'
                    )}
                  >
                    <p className="text-sm font-semibold text-ink">{opt.title}</p>
                    <p className="mt-1 text-xs text-muted">{opt.desc}</p>
                  </button>
                ))}
              </div>
              <Input
                label="Ghi chú giao hàng (tùy chọn)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="VD: Chung cư cần đăng ký thang máy, gọi trước 30 phút..."
              />
              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Quay lại
                </Button>
                <Button onClick={() => setStep(3)}>Tiếp tục bước 3</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="font-serif text-xl text-ink flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-olive" /> Mã giảm giá & Phương thức thanh toán
              </h2>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Nhập mã giảm giá (VD: FURNI10, WELCOME500K)"
                  className="flex-1 rounded-xl border border-wood/30 px-3.5 py-2.5 text-sm uppercase"
                />
                <Button
                  variant="secondary"
                  loading={validateCouponMut.isPending}
                  onClick={() => validateCouponMut.mutate()}
                >
                  Áp dụng
                </Button>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={cn(
                    'w-full rounded-2xl border p-4 text-left transition',
                    paymentMethod === 'COD'
                      ? 'border-olive bg-olive/5 ring-1 ring-olive'
                      : 'border-beige hover:border-wood'
                  )}
                >
                  <p className="text-sm font-semibold text-ink">
                    Thanh toán khi nhận hàng (COD)
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Kiểm tra sản phẩm khi nhận và thanh toán trực tiếp cho nhân viên giao lắp.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('VNPAY')}
                  className={cn(
                    'w-full rounded-2xl border p-4 text-left transition',
                    paymentMethod === 'VNPAY'
                      ? 'border-olive bg-olive/5 ring-1 ring-olive'
                      : 'border-beige hover:border-wood'
                  )}
                >
                  <p className="text-sm font-semibold text-ink">
                    Cổng thanh toán VNPay Sandbox (ATM / Thẻ / QR)
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Chuyển hướng sang cổng VNPay Sandbox có xác thực chữ ký HMAC-SHA512 và đối soát IPN tự động.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('MOMO_QR')}
                  className={cn(
                    'w-full rounded-2xl border p-4 text-left transition',
                    paymentMethod === 'MOMO_QR'
                      ? 'border-olive bg-olive/5 ring-1 ring-olive'
                      : 'border-beige hover:border-wood'
                  )}
                >
                  <p className="text-sm font-semibold text-ink flex items-center gap-1.5">
                    <QrCode className="h-4 w-4 text-pink-600" /> Chuyển khoản qua mã QR MoMo
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Quét mã QR MoMo thực, nhập đúng nội dung đơn hàng. Nhân viên sẽ đối soát và xác nhận thanh toán.
                  </p>
                </button>
              </div>

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Quay lại
                </Button>
                <Button
                  size="lg"
                  loading={placeOrderMut.isPending}
                  onClick={() => placeOrderMut.mutate()}
                >
                  <CheckCircle2 className="h-4 w-4" /> Xác nhận đặt hàng ({formatVND(totalAmount)})
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Order Summary */}
        <div className="lg:col-span-4 rounded-3xl border border-beige bg-white p-6 shadow-card space-y-4 sticky top-24">
          <h3 className="font-serif text-lg text-ink">Chi tiết đơn hàng</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {checkoutItems.map((item) => (
              <div key={item.id} className="flex justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-ink truncate">{item.productName}</p>
                  <p className="text-muted">
                    {item.variant.color} × {item.quantity}
                  </p>
                </div>
                <span className="font-semibold text-ink tabular-nums shrink-0">
                  {formatVND(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-y border-beige py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Tạm tính</span>
              <span className="tabular-nums">{formatVND(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Phí giao lắp</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}
              </span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#2F4432] font-medium">
                <span>Giảm giá ({appliedCoupon?.code})</span>
                <span className="tabular-nums">-{formatVND(discount)}</span>
              </div>
            )}
          </div>

          <div className="flex justify-between items-baseline">
            <span className="font-medium text-ink">Tổng thanh toán</span>
            <span className="text-2xl font-bold text-ink tabular-nums">
              {formatVND(totalAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* MoMo QR Payment Modal */}
      <Modal
        open={Boolean(momoOrderId)}
        onClose={() => momoOrderId && navigate(`/orders/${momoOrderId}`)}
        title="Thanh toán chuyển khoản MoMo QR"
      >
        <div className="text-center space-y-4">
          <img
            src="/images/momo-qr.jpg"
            alt="Mã QR MoMo FurniHome"
            className="mx-auto w-60 rounded-2xl border border-beige shadow-sm"
          />
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-wider text-brown">Chủ tài khoản MoMo</p>
            <p className="text-sm font-bold text-ink">PHAM NGOC CHAN VU</p>
            <p className="text-2xl font-bold text-olive mt-1 tabular-nums">
              {formatVND(momoOrderTotal || totalAmount)}
            </p>
          </div>
          <div className="rounded-xl bg-ivory border border-beige px-4 py-2.5 flex items-center justify-between gap-2 text-left">
            <div>
              <p className="text-[11px] text-muted">Nội dung chuyển khoản</p>
              <p className="font-mono text-sm font-semibold text-ink">
                FURNIHOME {momoOrderCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`FURNIHOME ${momoOrderCode}`);
                toast.success('Đã sao chép nội dung chuyển khoản');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-wood/30 px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-beige/40"
            >
              <Copy className="h-3.5 w-3.5" /> Sao chép
            </button>
          </div>
          <p className="text-xs text-muted">
            Sau khi chuyển khoản thành công, vui lòng bấm xác nhận bên dưới. Đơn hàng sẽ chuyển sang trạng thái chờ nhân viên đối soát.
          </p>
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => momoOrderId && navigate(`/orders/${momoOrderId}`)}
            >
              Thanh toán sau
            </Button>
            <Button
              className="flex-1"
              loading={momoConfirmMut.isPending}
              onClick={() => momoConfirmMut.mutate()}
            >
              Tôi đã chuyển khoản
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
