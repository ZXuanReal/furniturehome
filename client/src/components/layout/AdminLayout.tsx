import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  FolderTree,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  RotateCcw,
  Store,
  Tag,
  TicketPercent,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SeoHead } from '@/components/common/SeoHead';
import { cn } from '@/lib/utils';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sections = [
    {
      title: 'Tổng quan',
      items: [
        { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/admin/reports', label: 'Báo cáo thống kê', icon: BarChart3 },
      ],
    },
    {
      title: 'Sản phẩm & Danh mục',
      items: [
        { to: '/admin/products', label: 'Sản phẩm & Biến thể', icon: Package },
        { to: '/admin/categories', label: 'Danh mục', icon: FolderTree },
        { to: '/admin/brands-styles', label: 'Thương hiệu & Phong cách', icon: Tag },
      ],
    },
    {
      title: 'Kinh doanh & Kho',
      items: [
        { to: '/admin/orders', label: 'Đơn hàng', icon: ClipboardList },
        { to: '/admin/inventory', label: 'Kho hàng & Nhập xuất', icon: Boxes },
        { to: '/admin/coupons', label: 'Mã giảm giá', icon: TicketPercent },
        { to: '/admin/returns-warranties', label: 'Đổi trả & Bảo hành', icon: RotateCcw },
      ],
    },
    {
      title: 'Khách hàng & Hệ thống',
      items: [
        { to: '/admin/reviews', label: 'Kiểm duyệt đánh giá', icon: MessageSquare },
        { to: '/admin/users', label: 'Tài khoản khách hàng', icon: Users },
        { to: '/admin/employees', label: 'Nhân viên', icon: UserCog },
        { to: '/admin/activity-logs', label: 'Nhật ký hoạt động', icon: History },
      ],
    },
  ];

  const renderSidebarContent = (onNavigate?: () => void) => (
    <>
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-wood text-white font-serif font-bold">
            F
          </div>
          <div>
            <p className="text-sm font-bold text-white tracking-wide">FURNIHOME</p>
            <p className="text-[11px] text-stone-400">Admin Console</p>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Đóng menu"
            className="lg:hidden rounded-lg p-1.5 text-stone-300 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-3 space-y-5">
        {sections.map((sec) => (
          <div key={sec.title}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-stone-500">
              {sec.title}
            </p>
            <div className="space-y-0.5">
              {sec.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition',
                      isActive
                        ? 'bg-olive text-white shadow-sm'
                        : 'text-stone-300 hover:bg-white/5 hover:text-white'
                    )
                  }
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 p-4 space-y-2">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-stone-300 hover:bg-white/5 hover:text-white"
        >
          <Store className="h-4 w-4" /> Xem Storefront
        </Link>
        <div className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
            <p className="text-[11px] text-stone-400">{user?.role}</p>
          </div>
          <button
            onClick={() => void logout()}
            title="Đăng xuất"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-[#D48A7E]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F4EF] text-ink">
      <SeoHead
        title="FurniHome Admin Console"
        description="Trang quản trị hệ thống nội bộ FurniHome."
        noindex
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-sidebar text-stone-200 flex-col">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-sidebar text-stone-200 flex flex-col shadow-xl">
            {renderSidebarContent(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-stone-200 bg-white px-4 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu quản trị"
              className="lg:hidden rounded-lg p-1.5 text-ink hover:bg-stone-100 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-semibold text-ink truncate">
              Quản trị hệ thống FurniHome
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted shrink-0">
            <Link
              to="/staff"
              className="rounded-lg border border-stone-200 px-2.5 sm:px-3 py-1.5 hover:bg-stone-50 whitespace-nowrap"
            >
              <span className="hidden sm:inline">Chuyển sang </span>Staff View
            </Link>
          </div>
        </header>
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
