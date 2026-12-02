import { Request, Response } from 'express';
import { env } from '../../config/env';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { authService } from './auth.service';

const REFRESH_COOKIE_NAME = 'furnihome_refresh_token';

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    setRefreshCookie(res, result.refreshToken);
    return sendSuccess(
      res,
      { accessToken: result.accessToken, user: result.user },
      201
    );
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body);
    setRefreshCookie(res, result.refreshToken);
    return sendSuccess(res, {
      accessToken: result.accessToken,
      user: result.user,
    });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const token = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await authService.refresh(token);
    setRefreshCookie(res, result.refreshToken);
    return sendSuccess(res, {
      accessToken: result.accessToken,
      user: result.user,
    });
  }),

  logout: asyncHandler(async (_req: Request, res: Response) => {
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/api/v1/auth',
    });
    return sendSuccess(res, { message: 'Đăng xuất thành công' });
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.getMe(req.user!.userId);
    return sendSuccess(res, user);
  }),

  forgotPassword: asyncHandler(async (req: Request, res: Response) => {
    const data = await authService.forgotPassword(req.body.email);
    return sendSuccess(res, data);
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    const data = await authService.resetPassword(req.body.token, req.body.newPassword);
    return sendSuccess(res, data);
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const data = await authService.changePassword(
      req.user!.userId,
      req.body.currentPassword,
      req.body.newPassword
    );
    return sendSuccess(res, data);
  }),
};
