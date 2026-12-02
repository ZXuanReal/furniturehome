import { Router } from 'express';
import { ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { productController } from './product.controller';
import {
  createProductSchema,
  productQuerySchema,
  updateProductSchema,
} from './product.validation';

export const publicProductRouter = Router();
publicProductRouter.get('/', validate(productQuerySchema, 'query'), productController.listPublic);
publicProductRouter.get('/filters', productController.getFilters);
publicProductRouter.get('/compare', productController.compare);
publicProductRouter.get('/:id/variants', productController.getVariants);
publicProductRouter.get('/:slugOrId', productController.getDetail);

export const adminProductRouter = Router();
adminProductRouter.use(authenticate, authorize(ROLES.ADMIN));
adminProductRouter.get('/', productController.listAdmin);
adminProductRouter.post('/', validate(createProductSchema), productController.createProduct);
adminProductRouter.put('/:id', validate(updateProductSchema), productController.updateProduct);
adminProductRouter.delete('/:id', productController.deleteProduct);
