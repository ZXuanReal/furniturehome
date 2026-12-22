import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

import { AuthProvider } from '@/contexts/AuthContext';
import { CompareProvider } from '@/contexts/CompareContext';
import { ProtectedRoute, RoleRoute } from '@/routes/RouteGuards';

import { CustomerLayout } from '@/components/layout/CustomerLayout';
import { StaffLayout } from '@/components/layout/StaffLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';

import { LoginPage, RegisterPage } from '@/pages/auth/AuthPages';
import { HomePage } from '@/pages/customer/HomePage';
import { ProductsPage } from '@/pages/customer/ProductsPage';
import { ProductDetailPage } from '@/pages/customer/ProductDetailPage';
import { ComparePage } from '@/pages/customer/ComparePage';
import { WishlistPage } from '@/pages/customer/WishlistPage';
import { CartPage } from '@/pages/customer/CartPage';
import { CheckoutPage } from '@/pages/customer/CheckoutPage';
import { ProfilePage } from '@/pages/customer/ProfilePage';
import { OrderDetailPage } from '@/pages/customer/OrderDetailPage';
import { PaymentReturnPage } from '@/pages/customer/PaymentReturnPage';

import { StaffDashboardPage } from '@/pages/staff/StaffDashboardPage';
import { StaffOrdersPage, StaffOrderDetailPage } from '@/pages/staff/StaffOrdersPage';
import { StaffInventoryPage } from '@/pages/staff/StaffInventoryPage';
import { StaffSupportPage } from '@/pages/staff/StaffSupportPage';
import { StaffReturnsPage } from '@/pages/staff/StaffReturnsPage';

import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminCategoriesPage, AdminBrandsStylesPage } from '@/pages/admin/AdminCatalogPages';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminInventoryPage } from '@/pages/admin/AdminInventoryPage';
import { AdminCouponsPage } from '@/pages/admin/AdminCouponsPage';
import {
  AdminReviewsPage,
  AdminReturnsWarrantiesPage,
  AdminUsersPage,
  AdminEmployeesPage,
  AdminReportsPage,
  AdminActivityLogsPage,
} from '@/pages/admin/AdminOperationsPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 120_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CompareProvider>
          <BrowserRouter>
            <Routes>
              {/* Customer Storefront */}
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/products/:slug" element={<ProductDetailPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/payment/vnpay-return" element={<PaymentReturnPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/orders/:id" element={<OrderDetailPage />} />
                </Route>
              </Route>

              {/* Staff Dashboard */}
              <Route element={<RoleRoute allowedRoles={['STAFF', 'ADMIN']} />}>
                <Route path="/staff" element={<StaffLayout />}>
                  <Route index element={<StaffDashboardPage />} />
                  <Route path="orders" element={<StaffOrdersPage />} />
                  <Route path="orders/:id" element={<StaffOrderDetailPage />} />
                  <Route path="inventory" element={<StaffInventoryPage />} />
                  <Route path="support" element={<StaffSupportPage />} />
                  <Route path="returns" element={<StaffReturnsPage />} />
                </Route>
              </Route>

              {/* Admin Dashboard */}
              <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="brands-styles" element={<AdminBrandsStylesPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="returns-warranties" element={<AdminReturnsWarrantiesPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="employees" element={<AdminEmployeesPage />} />
                  <Route path="activity-logs" element={<AdminActivityLogsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              classNames: {
                toast:
                  '!rounded-2xl !border !border-wood/35 !bg-ivory/95 !text-ink !shadow-soft !backdrop-blur-md !px-4 !py-3.5 !font-sans',
                title: '!text-sm !font-medium !text-ink',
                description: '!text-xs !text-brown',
                success:
                  '!bg-[#F7F4EF] !border-[#333A32]/30 !text-[#1F241E] [&_[data-icon]]:!text-[#333A32]',
                info:
                  '!bg-[#F7F4EF] !border-[#B69A7B]/45 !text-[#1F241E] [&_[data-icon]]:!text-[#76624F]',
                warning:
                  '!bg-[#F5EFE6] !border-[#B69A7B]/60 !text-[#5C4530] [&_[data-icon]]:!text-[#9A6B3B]',
                error:
                  '!bg-[#FBF3F2] !border-[#C26D63]/45 !text-[#5B2722] [&_[data-icon]]:!text-[#A8443A]',
              },
            }}
          />
        </CompareProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
