import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle, ShieldAlert } from 'lucide-react';
import { customerOrdersApi } from '@/features/api';
import { getApiErrorMessage } from '@/lib/api/axios';
import { Button } from '@/components/common/Button';
import { formatVND } from '@/lib/utils';

type ReturnResult = {
  isValid: boolean;
  isSuccess: boolean;
  status?: string;
  orderId?: string;
  orderCode?: string;
  amount?: number;
  vnpTxnRef?: string;
  vnpTransactionNo?: string;
  vnpBankCode?: string;
  responseCode?: string;
  message: string;
};

export const PaymentReturnPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ReturnResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const rawSearch = `?${searchParams.toString()}`;
    if (!searchParams.get('vnp_TxnRef')) {
      setError('Không tìm thấy tham số giao dịch VNPay trong đường dẫn.');
      setLoading(false);
      return;
    }

    customerOrdersApi
      .verifyVNPayReturn(rawSearch)
      .then((res) => setResult(res))
      .catch((err) => setError(getApiErrorMessage(err, 'Không thể xác thực giao dịch VNPay')))
      .finally(() => setLoading(false));
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="rounded-3xl border border-beige bg-white p-8 shadow-card text-center space-y-5">
        {loading ? (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-olive" />
            <h1 className="font-serif text-2xl text-ink">Đang xác thực giao dịch VNPay...</h1>
            <p className="text-sm text-muted">
              Vui lòng không đóng trình duyệt trong khi hệ thống kiểm tra chữ ký thanh toán.
            </p>
          </>
        ) : error ? (
          <>
            <ShieldAlert className="mx-auto h-14 w-14 text-amber-500" />
            <h1 className="font-serif text-2xl text-ink">Không thể xác thực giao dịch</h1>
            <p className="text-sm text-muted">{error}</p>
            <div className="pt-2">
              <Link to="/profile">
                <Button>Xem danh sách đơn hàng</Button>
              </Link>
            </div>
          </>
        ) : result?.isValid && result.isSuccess ? (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h1 className="font-serif text-2xl text-ink">Thanh toán VNPay thành công!</h1>
            <p className="text-sm text-muted">{result.message}</p>
            <div className="rounded-2xl bg-ivory border border-beige p-4 text-left text-sm space-y-2">
              {result.orderCode && (
                <div className="flex justify-between">
                  <span className="text-muted">Mã đơn hàng</span>
                  <span className="font-semibold text-ink">{result.orderCode}</span>
                </div>
              )}
              {typeof result.amount === 'number' && (
                <div className="flex justify-between">
                  <span className="text-muted">Số tiền</span>
                  <span className="font-semibold text-olive tabular-nums">
                    {formatVND(result.amount)}
                  </span>
                </div>
              )}
              {result.vnpTransactionNo && (
                <div className="flex justify-between">
                  <span className="text-muted">Mã giao dịch VNPay</span>
                  <span className="font-mono text-xs text-ink">{result.vnpTransactionNo}</span>
                </div>
              )}
              {result.vnpBankCode && (
                <div className="flex justify-between">
                  <span className="text-muted">Ngân hàng</span>
                  <span className="font-medium text-ink">{result.vnpBankCode}</span>
                </div>
              )}
            </div>
            <div className="flex gap-3 justify-center pt-2">
              {result.orderId ? (
                <Link to={`/orders/${result.orderId}`}>
                  <Button>Xem chi tiết đơn hàng</Button>
                </Link>
              ) : (
                <Link to="/profile">
                  <Button>Xem đơn hàng của tôi</Button>
                </Link>
              )}
              <Link to="/products">
                <Button variant="outline">Tiếp tục mua sắm</Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-14 w-14 text-rose-600" />
            <h1 className="font-serif text-2xl text-ink">Thanh toán chưa thành công</h1>
            <p className="text-sm text-muted">
              {result?.message || 'Giao dịch VNPay thất bại hoặc đã bị hủy.'}
            </p>
            {result?.responseCode && (
              <p className="text-xs text-brown">Mã phản hồi VNPay: {result.responseCode}</p>
            )}
            <div className="flex gap-3 justify-center pt-2">
              {result?.orderId ? (
                <Link to={`/orders/${result.orderId}`}>
                  <Button>Quay lại đơn hàng để thanh toán lại</Button>
                </Link>
              ) : (
                <Link to="/profile">
                  <Button>Xem đơn hàng của tôi</Button>
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
