import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/jwt';

/**
 * Attaches req.user when a valid Bearer JWT is present; otherwise allows guest access without 401.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = decoded;
  } catch {
    req.user = undefined;
  }

  return next();
}
