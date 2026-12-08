import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock, Headphones, PackageCheck, RotateCcw, Truck } from 'lucide-react';
import { staffApi } from '@/features/api';
import { ErrorState, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { formatDate, formatVND } from '@/lib/utils';

export const StaffDashboardPage: React.FC = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['staff-dashboard'],
    queryFn: staffApi.getDashboard,
  });

  if (isLoading) return <TableSkeleton rows={6} />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  const kpis = [
    {
      label: 'Đơn chờ xác nhận',
      value: data.kpis.pendingOrders,
      icon: Clock,
      cls: 'bg-[#F7F1E4] text-[#7D5A2B] border border-[#E4D3B3]',
      to: '/staff/orders?status=PENDING',
    },
    {
      label: 'Đang chuẩn bị hàng',
      value: data.kpis.confirmedOrders + data.kpis.processingOrders,
      icon: PackageCheck,
      cls: 'bg-[#EEF1F3] text-[#3B4F5C] border border-[#CED8DE]',
      to: '/staff/orders?status=PROCESSING',
    },
    {
      label: 'Đang giao hàng',
      value: data.kpis.shippingOrders,
      icon: Truck,
      cls: 'bg-[#EAECE8] text-[#3B4A3E] border border-[#C6CFC7]',
      to: '/staff/orders?status=SHIPPING',
    },
    {
      label: 'Ticket cần hỗ trợ',
      value: data.kpis.openTickets,
      icon: Headphones,
      cls: 'bg-[#F2EDE6] text-[#5F4D3D] border border-[#D9CCB9]',
      to: '/staff/support',
    },
    {
      label: 'Yêu cầu đổi trả',
      value: data.kpis.pendingReturns,
      icon: RotateCcw,
      cls: 'bg-[#FBF1EE] text-[#943B2E] border border-[#E6C5BC]',
      to: '/staff/returns',
    },
    {
      label: 'Biến thể sắp hết hàng',
      value: data.kpis.lowStockVariants,
      icon: AlertTriangle,
      cls: 'bg-[#F7F1E4] text-[#8B5326] border border-[#DFC79F]',
      to: '/staff/inventory',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Tổng quan công việc hôm nay</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Theo dõi đơn hàng cần xử lý, tồn kho cảnh báo và phản hồi khách hàng.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            to={k.to}
            className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:shadow-soft transition"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              <p className="mt-1 text-3xl font-bold text-slate-900 tabular-nums">{k.value}</p>
            </div>
            <div className={`rounded-2xl p-3 ${k.cls}`}>
              <k.icon className="h-6 w-6" />
            </div>
          </Link>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900">Đơn hàng mới nhất</h3>
          <Link to="/staff/orders" className="text-xs font-medium text-olive hover:underline">
            Xem tất cả đơn →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-500">
                <th className="py-3 pr-4 whitespace-nowrap">Mã đơn</th>
                <th className="py-3 pr-4 whitespace-nowrap">Khách hàng</th>
                <th className="py-3 pr-4 whitespace-nowrap">Sản phẩm</th>
                <th className="py-3 pr-4 whitespace-nowrap">Tổng tiền</th>
                <th className="py-3 pr-4 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 pr-4 whitespace-nowrap">Ngày tạo</th>
                <th className="py-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.map((o) => (
                <tr key={o.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">{o.orderCode}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{o.shippingRecipient}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600 max-w-xs truncate">
                    {o.items?.map((i) => `${i.productName} (×${i.quantity})`).join(', ')}
                  </td>
                  <td className="py-3 pr-4 font-medium tabular-nums whitespace-nowrap">{formatVND(o.totalAmount)}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <StatusBadge status={o.orderStatus} type="order" />
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">{formatDate(o.createdAt)}</td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <Link
                      to={`/staff/orders/${o.id}`}
                      className="inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-olive px-3 py-1.5 text-xs font-medium text-white hover:bg-olive/90"
                    >
                      Xử lý
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
