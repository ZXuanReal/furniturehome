import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { cartController } from './cart.controller';
import { addCartItemSchema, updateCartItemSchema } from './cart.validation';

const router = Router();
router.use(authenticate);

router.get('/', cartController.getCart);
router.delete('/', cartController.clearCart);
router.post('/items', validate(addCartItemSchema), cartController.addItem);
router.patch('/items/:id', validate(updateCartItemSchema), cartController.updateItem);
router.delete('/items/:id', cartController.removeItem);

export default router;
