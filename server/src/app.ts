import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import swaggerUi from 'swagger-ui-express';

import { env } from './config/env';
import { loadOpenApiSpec } from './config/swagger';
import { errorHandler } from './middlewares/error.middleware';

import authRouter from './modules/auth/auth.routes';
import { userRouter, addressRouter } from './modules/users/user.routes';
import { publicCatalogRouter, adminCatalogRouter } from './modules/catalog/catalog.routes';
import { publicProductRouter, adminProductRouter } from './modules/products/product.routes';
import cartRouter from './modules/carts/cart.routes';
import wishlistRouter from './modules/wishlists/wishlist.routes';
import { customerOrderRouter, adminOrderRouter } from './modules/orders/order.routes';
import paymentRouter from './modules/payments/payment.routes';
import { publicCouponRouter, adminCouponRouter } from './modules/coupons/coupon.routes';
import {
  publicReviewRouter,
  customerReviewRouter,
  adminReviewRouter,
} from './modules/reviews/review.routes';
import {
  supportTicketRouter,
  returnRouter,
  warrantyRouter,
  adminAfterSalesRouter,
  uploadRouter,
} from './modules/support/support.routes';
import { adminInventoryRouter } from './modules/inventory/inventory.routes';
import staffRouter from './modules/staff/staff.routes';
import { publicSettingsRouter, adminRouter } from './modules/admin/admin.routes';
import chatRouter from './modules/chat/chat.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

if (env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Static uploads
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Swagger OpenAPI Docs
const openApiSpec = loadOpenApiSpec();
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'furnihome-api',
      status: 'OK',
      timestamp: new Date().toISOString(),
    },
  });
});

// Mount /api/v1 routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/addresses', addressRouter);
app.use('/api/v1/settings', publicSettingsRouter);
app.use('/api/v1', publicCatalogRouter);
app.use('/api/v1/products', publicProductRouter);
app.use('/api/v1', publicReviewRouter);

app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/wishlist', wishlistRouter);
app.use('/api/v1/coupons', publicCouponRouter);
app.use('/api/v1/orders', customerOrderRouter);
app.use('/api/v1/payments', paymentRouter);
app.use('/api/v1/reviews', customerReviewRouter);
app.use('/api/v1/support-tickets', supportTicketRouter);
app.use('/api/v1/returns', returnRouter);
app.use('/api/v1/warranties', warrantyRouter);
app.use('/api/v1/uploads', uploadRouter);
app.use('/api/v1/chat', chatRouter);

// Staff routes
app.use('/api/v1/staff', staffRouter);

// Admin routes
app.use('/api/v1/admin', adminCatalogRouter);
app.use('/api/v1/admin/products', adminProductRouter);
app.use('/api/v1/admin/orders', adminOrderRouter);
app.use('/api/v1/admin/inventory', adminInventoryRouter);
app.use('/api/v1/admin/coupons', adminCouponRouter);
app.use('/api/v1/admin/reviews', adminReviewRouter);
app.use('/api/v1/admin', adminAfterSalesRouter);
app.use('/api/v1/admin', adminRouter);

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Endpoint không tồn tại' },
  });
});

app.use(errorHandler);

export default app;
