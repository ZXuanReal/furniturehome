import { Router } from 'express';
import { ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { inventoryController } from './inventory.controller';
import {
  createInventoryTxSchema,
  reviewInventoryRequestSchema,
} from './inventory.validation';

export const adminInventoryRouter = Router();
adminInventoryRouter.use(authenticate, authorize(ROLES.ADMIN));

adminInventoryRouter.get('/', inventoryController.getStock);
adminInventoryRouter.get('/transactions', inventoryController.getTransactions);
adminInventoryRouter.post(
  '/transactions',
  validate(createInventoryTxSchema),
  inventoryController.createTransaction
);
adminInventoryRouter.get('/requests', inventoryController.listRequests);
adminInventoryRouter.patch(
  '/requests/:id',
  validate(reviewInventoryRequestSchema),
  inventoryController.reviewRequest
);
