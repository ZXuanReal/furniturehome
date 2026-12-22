import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Boxes,
  ClipboardList,
  Headphones,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Store,
  User,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SeoHead } from '@/components/common/SeoHead';
import { cn } from '@/lib/utils';

export const StaffLayout: React.FC = () => {
  const { user, logout } = useAuth();

  const navItems = [
    { to: '/staff', label: 'Tổng quan công việc', icon: LayoutDashboard, end: true },
    { to: '/staff/orders', label: 'Xử lý đơn hàng', icon: ClipboardList },
    { to: '/staff/inventory', label: 'Tra cứu tồn kho', icon: Boxes },
    { to: '/staff/support', label: 'Hỗ trợ khách hàng', icon: Headphones },
    { to: '/staff/returns', label: 'Yêu cầu đổi trả', icon: RotateCcw },
    { to: '/profile', label: 'Hồ sơ cá nhân', icon: User },
  ];

  return (
    <div className="min-h-screen flex bg-[#F7F4EF] text-ink">
      <SeoHead
        title="FurniHome Staff Workspace"
        description="Không gian vận hành nội bộ dành cho nhân viên FurniHome."
        noindex
      />
      <aside className="w-64 shrink-0 border-r border-beige bg-white flex flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-beige/70 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-olive text-white font-serif font-bold">
            F
          </div>
          <div>
            <p className="text-sm font-bold text-ink leading-tight">FurniHome</p>
            <p className="text-[11px] font-medium text-brown">Staff Workspace</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-olive text-white shadow-sm'
                    : 'text-brown hover:bg-beige/40 hover:text-ink'
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-beige/70 p-4 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-brown hover:bg-beige/40 hover:text-ink"
          >
            <Store className="h-4 w-4" /> Xem trang bán hàng
          </Link>
          <div className="flex items-center justify-between rounded-xl bg-[#F7F4EF] px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">{user?.fullName}</p>
              <p className="text-[11px] text-muted">{user?.role}</p>
            </div>
            <button
              onClick={() => void logout()}
              title="Đăng xuất"
              className="rounded-lg p-1.5 text-muted hover:bg-beige/60 hover:text-[#9E4435]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-beige bg-white px-6 flex items-center justify-between">
          <h1 className="text-sm font-semibold text-ink">
            Hệ thống Vận hành & Chăm sóc khách hàng
          </h1>
          <span className="text-xs text-muted">
            {new Date().toLocaleDateString('vi-VN', {
              weekday: 'long',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })}
          </span>
        </header>
        <main className="flex-1 p-6 overflow-x-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
