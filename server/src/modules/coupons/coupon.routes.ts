import { Router } from 'express';
import { ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { couponController } from './coupon.controller';
import { couponSchema, validateCouponSchema } from './coupon.validation';

export const publicCouponRouter = Router();
publicCouponRouter.use(authenticate);
publicCouponRouter.post('/validate', validate(validateCouponSchema), couponController.validate);

export const adminCouponRouter = Router();
adminCouponRouter.use(authenticate, authorize(ROLES.ADMIN));
adminCouponRouter.get('/', couponController.listAdmin);
adminCouponRouter.post('/', validate(couponSchema), couponController.create);
adminCouponRouter.put('/:id', couponController.update);
adminCouponRouter.delete('/:id', couponController.delete);
