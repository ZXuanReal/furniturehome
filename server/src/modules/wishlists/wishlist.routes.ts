import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { wishlistController } from './wishlist.controller';

const router = Router();
router.use(authenticate);

router.get('/', wishlistController.getWishlist);
router.post(
  '/',
  validate(z.object({ productId: z.string().min(1) })),
  wishlistController.addProduct
);
router.post(
  '/items',
  validate(z.object({ productId: z.string().min(1) })),
  wishlistController.addProduct
);
router.delete('/:productId', wishlistController.removeProduct);
router.delete('/items/:productId', wishlistController.removeProduct);

export default router;
