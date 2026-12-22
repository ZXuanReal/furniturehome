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
  AdminSettingsPage,
  AdminActivityLogsPage,
} from '@/pages/admin/AdminOperationsPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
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
                  <Route path="settings" element={<AdminSettingsPage />} />
                  <Route path="activity-logs" element={<AdminActivityLogsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </CompareProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
