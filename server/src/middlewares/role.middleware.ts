import { NextFunction, Request, Response } from 'express';
import { RoleType } from '../constants/enums';
import { ApiError } from '../utils/ApiError';

export function authorize(...allowedRoles: RoleType[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden('Tài khoản của bạn không có quyền thực hiện thao tác này')
      );
    }

    return next();
  };
}
