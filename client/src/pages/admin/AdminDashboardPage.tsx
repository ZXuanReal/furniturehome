import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, DollarSign, Package, ShoppingBag, Users } from 'lucide-react';
import { adminApi } from '@/features/api';
import { ErrorState, StatusBadge, TableSkeleton } from '@/components/common/Feedback';
import { formatDate, formatVND, ORDER_STATUS_META } from '@/lib/utils';

const PIE_COLORS = ['#333A32', '#B69A7B', '#4E6B52', '#C59A5B', '#556B78', '#A34A3B'];

export const AdminDashboardPage: React.FC = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminApi.getDashboard,
  });

  if (isLoading) return <TableSkeleton rows={8} />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  const kpiCards = [
    {
      label: 'Doanh thu hoàn thành',
      value: formatVND(data.kpis.totalRevenue),
      sub: `${data.kpis.completedOrdersCount} đơn thành công`,
      icon: DollarSign,
      bg: 'bg-[#EDF2EC]/70 border-[#C8D6C6]',
      iconCls: 'bg-[#E2EBE0] text-[#2F4432]',
    },
    {
      label: 'Tổng đơn hàng',
      value: String(data.kpis.totalOrders),
      sub: `${data.kpis.pendingOrders} đơn chờ xác nhận`,
      icon: ShoppingBag,
      bg: 'bg-[#EEF1F3]/70 border-[#CED8DE]',
      iconCls: 'bg-[#E3E9ED] text-[#3B4F5C]',
    },
    {
      label: 'Cảnh báo tồn kho',
      value: String(data.kpis.lowStockCount),
      sub: `${data.kpis.outOfStockCount} biến thể hết hàng`,
      icon: AlertTriangle,
      bg: 'bg-[#F7F1E4]/70 border-[#E4D3B3]',
      iconCls: 'bg-[#EFE5D1] text-[#7D5A2B]',
    },
    {
      label: 'Khách hàng & Sản phẩm',
      value: String(data.kpis.totalCustomers),
      sub: `${data.kpis.totalProducts} sản phẩm đang bán`,
      icon: Users,
      bg: 'bg-[#F2EDE6]/80 border-[#D9CCB9]',
      iconCls: 'bg-[#E8DFD2] text-[#5F4D3D]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-ink">Dashboard Tổng quan</h2>
          <p className="text-xs text-muted">
            Doanh thu chỉ tính trên đơn hàng đã hoàn thành (COMPLETED) theo quy tắc nghiệp vụ.
          </p>
        </div>
        <Link
          to="/admin/reports"
          className="rounded-xl bg-olive px-4 py-2 text-xs font-medium text-white hover:bg-olive/90"
        >
          Xem báo cáo chi tiết
        </Link>
      </div>

      {/* KPI Row (inspired by Screenshot 103808 & 104021) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpiCards.map((c) => (
          <div key={c.label} className={`rounded-2xl border p-5 ${c.bg}`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-slate-600">{c.label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{c.value}</p>
                <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
              </div>
              <div className={`rounded-xl p-2.5 ${c.iconCls}`}>
                <c.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl border border-stone-200 bg-white p-6">
          <h3 className="text-base font-semibold text-ink mb-4">Biểu đồ doanh thu theo tháng</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenueChart}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#333A32" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#333A32" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000000)}tr`}
                />
                <Tooltip formatter={(value) => formatVND(Number(value))} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Doanh thu"
                  stroke="#333A32"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-stone-200 bg-white p-6">
          <h3 className="text-base font-semibold text-ink mb-4">Cơ cấu trạng thái đơn hàng</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.orderStatusChart.map((d) => ({
                    name: ORDER_STATUS_META[d.status]?.label ?? d.status,
                    value: d.count,
                  }))}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {data.orderStatusChart.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 text-xs">
            {data.orderStatusChart.map((d, i) => (
              <div key={d.status} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  {ORDER_STATUS_META[d.status]?.label ?? d.status}
                </span>
                <span className="font-semibold">{d.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Selling & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 bg-white p-6">
          <h3 className="text-base font-semibold text-ink mb-4 flex items-center gap-2">
            <Package className="h-4 w-4 text-olive" /> Top sản phẩm bán chạy
          </h3>
          {data.topSellingProducts.length === 0 ? (
            <p className="text-sm text-muted">Chưa có dữ liệu bán hàng.</p>
          ) : (
            <div className="space-y-3">
              {data.topSellingProducts.map((p, idx) => (
                <div key={p.productName} className="flex items-center justify-between border-b border-stone-100 pb-2.5 last:border-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-beige/70 text-xs font-bold text-ink">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{p.productName}</p>
                      <p className="text-xs text-muted">Đã bán: {p.totalSold}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-olive tabular-nums">
                    {formatVND(p.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-stone-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-ink">Đơn hàng gần đây</h3>
            <Link to="/admin/orders" className="text-xs font-medium text-olive hover:underline">
              Quản lý đơn →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-100 text-left text-xs uppercase text-muted">
                  <th className="py-2 pr-3">Mã đơn</th>
                  <th className="py-2 pr-3">Khách hàng</th>
                  <th className="py-2 pr-3">Tổng tiền</th>
                  <th className="py-2 pr-3">Trạng thái</th>
                  <th className="py-2">Ngày tạo</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((o) => (
                  <tr key={o.id} className="border-b border-stone-100 last:border-0">
                    <td className="py-2.5 pr-3 font-semibold">{o.orderCode}</td>
                    <td className="py-2.5 pr-3">{o.shippingRecipient}</td>
                    <td className="py-2.5 pr-3 tabular-nums font-medium">{formatVND(o.totalAmount)}</td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge status={o.orderStatus} type="order" />
                    </td>
                    <td className="py-2.5 text-xs text-muted">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
