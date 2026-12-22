import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Heart,
  LogOut,
  Menu,
  Scale,
  Search,
  ShoppingBag,
  User,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCompare } from '@/contexts/CompareContext';
import { cartApi, catalogApi, wishlistApi } from '@/features/api';
import { ChatWidget } from '@/components/chat/ChatWidget';
import { cn, formatVND, resolveImageUrl } from '@/lib/utils';

export const CustomerLayout: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { items: compareItems, activeGroupLabel, removeCompare, clearCompare } = useCompare();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: catalogApi.getSettings,
  });

  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: cartApi.get,
    enabled: isAuthenticated,
  });

  const { data: wishlist } = useQuery({
    queryKey: ['wishlist'],
    queryFn: wishlistApi.get,
    enabled: isAuthenticated,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
      setSearchOpen(false);
    }
  };

  const navLinks = [
    { to: '/products', label: 'Sản phẩm' },
    { to: '/products?category=phong-khach', label: 'Phòng khách' },
    { to: '/products?category=phong-ngu', label: 'Phòng ngủ' },
    { to: '/products?category=phong-an', label: 'Phòng ăn' },
    { to: '/compare', label: 'So sánh' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      {/* Top Promo Bar */}
      <div className="bg-olive text-ivory/90 text-[11px] tracking-wider uppercase py-2 text-center px-4">
        Miễn phí vận chuyển & lắp đặt nội thành cho đơn hàng từ 5.000.000 ₫ · Bảo hành lên đến 36 tháng
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 border-b border-beige/80 bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          {/* Left: Mobile toggle + Logo */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden rounded-lg p-1.5 sm:p-2 text-ink hover:bg-beige/50 shrink-0"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link
              to="/"
              className="font-serif text-xl sm:text-2xl tracking-wide text-ink font-semibold truncate"
            >
              {settings?.storeName || 'FURNIHOME'}
            </Link>
          </div>

          {/* Center: Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-sm">
            {navLinks.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  cn(
                    'transition-colors hover:text-brown',
                    isActive ? 'text-ink font-medium' : 'text-brown/80'
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Search, Wishlist, Cart, Account */}
          <div className="flex items-center gap-0.5 sm:gap-3 shrink-0">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="rounded-full p-1.5 sm:p-2 text-ink hover:bg-beige/60"
              title="Tìm kiếm"
            >
              <Search className="h-5 w-5" />
            </button>

            <Link
              to="/wishlist"
              className="relative rounded-full p-1.5 sm:p-2 text-ink hover:bg-beige/60"
              title="Yêu thích"
            >
              <Heart className="h-5 w-5" />
              {wishlist && wishlist.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-wood px-1 text-[10px] font-semibold text-white">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/cart"
              className="relative rounded-full p-1.5 sm:p-2 text-ink hover:bg-beige/60"
              title="Giỏ hàng"
            >
              <ShoppingBag className="h-5 w-5" />
              {cart && cart.totalQuantity > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-olive px-1 text-[10px] font-semibold text-white">
                  {cart.totalQuantity}
                </span>
              )}
            </Link>

            {isAuthenticated && user ? (
              <div className="flex items-center gap-1 sm:gap-2 pl-1 sm:pl-2 border-l border-beige">
                {user.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    className="hidden sm:inline-flex items-center gap-1 rounded-full bg-olive px-3 py-1.5 text-xs font-medium text-white hover:bg-olive/90"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" /> Admin
                  </Link>
                )}
                {user.role === 'STAFF' && (
                  <Link
                    to="/staff"
                    className="hidden sm:inline-flex items-center gap-1 rounded-full bg-olive px-3 py-1.5 text-xs font-medium text-white hover:bg-olive/90"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" /> Staff
                  </Link>
                )}
                <Link
                  to="/profile"
                  aria-label="Hồ sơ cá nhân"
                  className="inline-flex items-center gap-1.5 rounded-full bg-beige/70 p-1.5 sm:px-3 sm:py-1.5 text-xs font-medium text-ink hover:bg-beige"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden md:inline max-w-[110px] truncate">{user.fullName}</span>
                </Link>
                <button
                  onClick={() => void logout()}
                  title="Đăng xuất"
                  className="rounded-full p-1.5 sm:p-2 text-brown hover:bg-beige/60"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                aria-label="Đăng nhập"
                className="ml-0.5 sm:ml-1 inline-flex items-center gap-1.5 rounded-full bg-olive px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs font-medium text-white hover:bg-olive/90 shrink-0"
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>

        {/* Search Slide Down */}
        {searchOpen && (
          <div className="border-t border-beige bg-white/95 py-4 px-4">
            <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl gap-2">
              <input
                type="text"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm sofa, bàn trà, giường gỗ sồi, hoặc mã SKU..."
                className="flex-1 rounded-full border border-wood/40 bg-ivory/60 px-5 py-2.5 text-sm focus:border-olive focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-olive px-6 py-2.5 text-sm font-medium text-white hover:bg-olive/90"
              >
                Tìm kiếm
              </button>
            </form>
          </div>
        )}

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-beige bg-ivory px-4 py-4 space-y-2">
            {navLinks.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-beige/50"
              >
                {n.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Floating Comparison Bar */}
      {compareItems.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[94%] max-w-4xl -translate-x-1/2 rounded-2xl border border-wood/30 bg-white/95 p-3 shadow-xl backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 overflow-x-auto">
              <div className="flex flex-col shrink-0">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-olive">
                  <Scale className="h-4 w-4" /> So sánh ({compareItems.length}/3)
                </span>
                {activeGroupLabel && (
                  <span className="text-[11px] font-medium text-brown">
                    Nhóm: {activeGroupLabel}
                  </span>
                )}
              </div>
              {compareItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl border border-beige bg-ivory px-2.5 py-1.5"
                >
                  <img
                    src={resolveImageUrl(item.imageUrl)}
                    alt={item.name}
                    className="h-8 w-8 rounded-lg object-cover"
                  />
                  <div className="max-w-[140px]">
                    <p className="truncate text-xs font-medium text-ink">{item.name}</p>
                    <p className="text-[11px] text-brown">{formatVND(item.minPrice)}</p>
                  </div>
                  <button
                    onClick={() => removeCompare(item.id)}
                    className="text-muted hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={clearCompare}
                className="text-xs text-muted hover:text-ink underline"
              >
                Xóa tất cả
              </button>
              {compareItems.length < 2 ? (
                <button
                  type="button"
                  onClick={() =>
                    toast.info('Vui lòng chọn từ 2 đến 3 sản phẩm cùng loại để so sánh')
                  }
                  className="rounded-full border border-beige bg-ivory px-4 py-2 text-xs font-medium text-brown hover:bg-beige/60 transition"
                >
                  Chọn thêm {2 - compareItems.length} sản phẩm
                </button>
              ) : (
                <Link
                  to="/compare"
                  className="rounded-full bg-olive px-4 py-2 text-xs font-medium text-white hover:bg-olive/90 transition"
                >
                  So sánh ngay
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-16 border-t border-beige bg-white">
        <div className="bg-ink text-ivory py-12 px-4">
          <div className="mx-auto max-w-3xl text-center space-y-3">
            <h3 className="font-serif text-2xl md:text-3xl">Không gian sống mang dấu ấn riêng</h3>
            <p className="text-sm text-ivory/75">
              {settings?.tagline || 'Make Your Space Feel Like Home.'} · Nhận cảm hứng bài trí nội thất mỗi tháng.
            </p>
          </div>
        </div>
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
          <div>
            <h4 className="font-serif text-xl font-semibold text-ink mb-3">
              {settings?.storeName || 'FURNIHOME'}
            </h4>
            <p className="text-sm text-muted leading-relaxed">
              Nền tảng nội thất hiện đại theo phong cách Scandinavian & Japandi, tập trung vào sự vừa vặn và bền vững cho từng căn phòng.
            </p>
          </div>
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-brown mb-3">Không gian</h5>
            <ul className="space-y-2 text-sm text-muted">
              <li><Link to="/products?category=phong-khach" className="hover:text-ink">Phòng khách</Link></li>
              <li><Link to="/products?category=phong-ngu" className="hover:text-ink">Phòng ngủ</Link></li>
              <li><Link to="/products?category=phong-an" className="hover:text-ink">Phòng ăn & Bếp</Link></li>
              <li><Link to="/products?category=phong-lam-viec" className="hover:text-ink">Phòng làm việc</Link></li>
            </ul>
          </div>
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-brown mb-3">Chính sách</h5>
            <ul className="space-y-2 text-sm text-muted">
              <li>{settings?.shippingPolicy || 'Giao lắp nội thành nhanh chóng'}</li>
              <li>{settings?.warrantyPolicy || 'Bảo hành lên đến 36 tháng'}</li>
              <li>{settings?.returnPolicy || 'Đổi trả linh hoạt trong 7 ngày'}</li>
            </ul>
          </div>
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-brown mb-3">Liên hệ Showroom</h5>
            <ul className="space-y-2 text-sm text-muted">
              <li>Địa chỉ: {settings?.storeAddress || '128 Thảo Điền, TP. Thủ Đức, TP.HCM'}</li>
              <li>Hotline: {settings?.contactPhone || '1900 6868'}</li>
              <li>Email: {settings?.contactEmail || 'hello@furnihome.vn'}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-beige/60 py-5 text-center text-xs text-muted">
          © {new Date().getFullYear()} FurniHome. Make Your Space Feel Like Home.
        </div>
      </footer>

      <ChatWidget />
    </div>
  );
};
