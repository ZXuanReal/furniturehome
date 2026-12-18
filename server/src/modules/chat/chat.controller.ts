import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { chatService } from './chat.service';
import { chatHistoryService } from './chat.history.service';
import { tryOnService } from './tryon.service';
import { ChatMessageInput, CreateSessionInput, TryOnInput } from './chat.validation';

export const chatController = {
  sendMessage: asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as ChatMessageInput;
    const result = await chatService.handleMessage(body, req.user);
    return sendSuccess(res, result);
  }),

  listSessions: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.userId) {
      throw ApiError.unauthorized();
    }
    const sessions = await chatHistoryService.listSessions(req.user.userId);
    return sendSuccess(res, sessions);
  }),

  createSession: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.userId) {
      throw ApiError.unauthorized();
    }
    const body = req.body as CreateSessionInput;
    const session = await chatHistoryService.createSession(req.user.userId, body.title);
    return sendSuccess(res, session, 201);
  }),

  getSessionMessages: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.userId) {
      throw ApiError.unauthorized();
    }
    const data = await chatHistoryService.getSessionMessages(
      req.user.userId,
      String(req.params.id)
    );
    return sendSuccess(res, data);
  }),

  deleteSession: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.userId) {
      throw ApiError.unauthorized();
    }
    const result = await chatHistoryService.deleteSession(
      req.user.userId,
      String(req.params.id)
    );
    return sendSuccess(res, result);
  }),

  roomTryOn: asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw ApiError.validation('Vui lòng tải lên ảnh căn phòng (JPG, PNG hoặc WEBP)');
    }
    if (!req.user?.userId) {
      throw ApiError.unauthorized();
    }

    const body = req.body as TryOnInput;
    const result = await tryOnService.generateRoomTryOn({
      roomImageBuffer: req.file.buffer,
      roomImageMimeType: req.file.mimetype,
      variantId: body.variantId,
      placementHint: body.placementHint,
      userId: req.user.userId,
    });

    return sendSuccess(res, result);
  }),
};
