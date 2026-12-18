import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware';
import { optionalAuth } from '../../middlewares/optionalAuth.middleware';
import { chatMessageLimiter } from '../../middlewares/rateLimit.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { chatController } from './chat.controller';
import {
  chatMessageSchema,
  createSessionSchema,
  sessionIdParamSchema,
} from './chat.validation';

const router = Router();

router.post(
  '/message',
  optionalAuth,
  chatMessageLimiter,
  validate(chatMessageSchema),
  chatController.sendMessage
);

router.get('/sessions', authenticate, chatController.listSessions);
router.post('/sessions', authenticate, validate(createSessionSchema), chatController.createSession);
router.get(
  '/sessions/:id/messages',
  authenticate,
  validate(sessionIdParamSchema, 'params'),
  chatController.getSessionMessages
);
router.delete(
  '/sessions/:id',
  authenticate,
  validate(sessionIdParamSchema, 'params'),
  chatController.deleteSession
);

export default router;
