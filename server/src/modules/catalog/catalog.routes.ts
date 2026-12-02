import { Router } from 'express';
import { ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { catalogController } from './catalog.controller';
import { brandSchema, categorySchema, styleSchema } from './catalog.validation';

export const publicCatalogRouter = Router();
publicCatalogRouter.get('/categories', catalogController.getCategories);
publicCatalogRouter.get('/brands', catalogController.getBrands);
publicCatalogRouter.get('/styles', catalogController.getStyles);

export const adminCatalogRouter = Router();
adminCatalogRouter.use(authenticate, authorize(ROLES.ADMIN));

adminCatalogRouter.get('/categories', catalogController.getAdminCategories);
adminCatalogRouter.post('/categories', validate(categorySchema), catalogController.createCategory);
adminCatalogRouter.put('/categories/:id', validate(categorySchema.partial()), catalogController.updateCategory);
adminCatalogRouter.delete('/categories/:id', catalogController.deleteCategory);

adminCatalogRouter.get('/brands', catalogController.getAdminBrands);
adminCatalogRouter.post('/brands', validate(brandSchema), catalogController.createBrand);
adminCatalogRouter.put('/brands/:id', validate(brandSchema.partial()), catalogController.updateBrand);
adminCatalogRouter.delete('/brands/:id', catalogController.deleteBrand);

adminCatalogRouter.get('/styles', catalogController.getStyles);
adminCatalogRouter.post('/styles', validate(styleSchema), catalogController.createStyle);
adminCatalogRouter.put('/styles/:id', validate(styleSchema.partial()), catalogController.updateStyle);
adminCatalogRouter.delete('/styles/:id', catalogController.deleteStyle);
