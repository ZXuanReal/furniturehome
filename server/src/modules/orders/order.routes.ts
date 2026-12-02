import { Router } from 'express';
import { ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { orderController } from './order.controller';
import { createOrderSchema, updateOrderStatusSchema } from './order.validation';

export const customerOrderRouter = Router();
customerOrderRouter.use(authenticate);
customerOrderRouter.post('/', validate(createOrderSchema), orderController.createOrder);
customerOrderRouter.get('/', orderController.listMyOrders);
customerOrderRouter.get('/my-orders', orderController.listMyOrders);
customerOrderRouter.get('/:id', orderController.getMyOrderDetail);
customerOrderRouter.post('/:id/cancel', orderController.cancelMyOrder);

export const adminOrderRouter = Router();
adminOrderRouter.use(authenticate, authorize(ROLES.ADMIN));
adminOrderRouter.get('/', orderController.listAdminOrders);
adminOrderRouter.get('/:id', orderController.getAdminOrderDetail);
adminOrderRouter.patch(
  '/:id/status',
  validate(updateOrderStatusSchema),
  orderController.updateStatusByAdmin
);
