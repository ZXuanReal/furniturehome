import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Boxes,
  ClipboardList,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Store,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SeoHead } from '@/components/common/SeoHead';
import { cn } from '@/lib/utils';

export const StaffLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems = [
    { to: '/staff', label: 'Tổng quan công việc', icon: LayoutDashboard, end: true },
    { to: '/staff/orders', label: 'Xử lý đơn hàng', icon: ClipboardList },
    { to: '/staff/inventory', label: 'Tra cứu tồn kho', icon: Boxes },
    { to: '/staff/support', label: 'Hỗ trợ khách hàng', icon: Headphones },
    { to: '/staff/returns', label: 'Yêu cầu đổi trả', icon: RotateCcw },
    { to: '/profile', label: 'Hồ sơ cá nhân', icon: User },
  ];

  const renderSidebarContent = (onNavigate?: () => void) => (
    <>
      <div className="flex h-16 items-center justify-between border-b border-beige/70 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-olive text-white font-serif font-bold">
            F
          </div>
          <div>
            <p className="text-sm font-bold text-ink leading-tight">FurniHome</p>
            <p className="text-[11px] font-medium text-brown">Staff Workspace</p>
          </div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Đóng menu"
            className="lg:hidden rounded-lg p-1.5 text-brown hover:bg-beige/40"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 p-3 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                isActive
                  ? 'bg-olive text-white shadow-sm'
                  : 'text-brown hover:bg-beige/40 hover:text-ink'
              )
            }
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-beige/70 p-4 space-y-2">
        <Link
          to="/"
          onClick={onNavigate}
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
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F4EF] text-ink">
      <SeoHead
        title="FurniHome Staff Workspace"
        description="Không gian vận hành nội bộ dành cho nhân viên FurniHome."
        noindex
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-beige bg-white flex-col">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-white border-r border-beige flex flex-col shadow-xl">
            {renderSidebarContent(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-beige bg-white px-4 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu nhân viên"
              className="lg:hidden rounded-lg p-1.5 text-ink hover:bg-beige/40 shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-semibold text-ink truncate">
              Hệ thống Vận hành &amp; CSKH
            </h1>
          </div>
          <span className="hidden sm:inline text-xs text-muted shrink-0">
            {new Date().toLocaleDateString('vi-VN', {
              weekday: 'long',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })}
          </span>
        </header>
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-x-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
