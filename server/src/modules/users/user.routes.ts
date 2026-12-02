import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { userController } from './user.controller';
import { addressSchema, updateProfileSchema } from './user.validation';

export const userRouter = Router();
userRouter.use(authenticate);
userRouter.get('/me', userController.getMe);
userRouter.patch('/me', validate(updateProfileSchema), userController.updateMe);

export const addressRouter = Router();
addressRouter.use(authenticate);
addressRouter.get('/', userController.listAddresses);
addressRouter.post('/', validate(addressSchema), userController.createAddress);
addressRouter.patch('/:id', validate(addressSchema.partial()), userController.updateAddress);
addressRouter.delete('/:id', userController.deleteAddress);
