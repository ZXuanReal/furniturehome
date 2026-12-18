import { NextFunction, Request, Response, Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middlewares/auth.middleware';
import { optionalAuth } from '../../middlewares/optionalAuth.middleware';
import { chatMessageLimiter, tryOnLimiter } from '../../middlewares/rateLimit.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { ApiError } from '../../utils/ApiError';
import { chatController } from './chat.controller';
import {
  chatMessageSchema,
  createSessionSchema,
  sessionIdParamSchema,
  tryOnSchema,
} from './chat.validation';

const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_ROOM_IMAGE_BYTES = 5 * 1024 * 1024;

const tryOnUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ROOM_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        ApiError.validation('Chỉ chấp nhận ảnh định dạng JPG, PNG hoặc WEBP (tối đa 5MB)', [
          { field: 'roomImage', message: 'Định dạng tệp không được hỗ trợ' },
        ])
      );
    }
  },
});

function handleTryOnUpload(req: Request, res: Response, next: NextFunction) {
  tryOnUpload.single('roomImage')(req, res, (err: unknown) => {
    if (!err) {
      if (!req.file) {
        return next(
          ApiError.validation('Vui lòng tải lên ảnh căn phòng (JPG, PNG hoặc WEBP)', [
            { field: 'roomImage', message: 'Thiếu ảnh căn phòng' },
          ])
        );
      }
      return next();
    }

    if (err instanceof ApiError) {
      return next(err);
    }

    if (err instanceof multer.MulterError) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Kích thước ảnh vượt quá giới hạn tối đa 5MB'
          : err.message;
      return next(
        ApiError.validation(msg, [{ field: 'roomImage', message: msg }])
      );
    }

    return next(err);
  });
}

const router = Router();

router.post('/message', optionalAuth, chatMessageLimiter, validate(chatMessageSchema), chatController.sendMessage);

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

router.post(
  '/try-on',
  authenticate,
  tryOnLimiter,
  handleTryOnUpload,
  validate(tryOnSchema),
  chatController.roomTryOn
);

export default router;
