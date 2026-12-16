import type { NextFunction, Request, Response } from 'express';
import { HttpError } from './errorHandler.js';
import type { IAuthService } from '../services/authService.js';

export const SESSION_COOKIE_NAME = 'mh_session';

export interface AuthenticatedRequest extends Request {
  authUserId?: string;
}

export function createAuthMiddleware(authService: IAuthService) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    let token: string | undefined;

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.slice('Bearer '.length).trim();
    } else if (typeof req.cookies?.[SESSION_COOKIE_NAME] === 'string') {
      token = req.cookies[SESSION_COOKIE_NAME];
    }

    if (!token) {
      next(new HttpError(401, 'Not authenticated'));
      return;
    }

    try {
      req.authUserId = authService.verifyToken(token);
      next();
    } catch (err) {
      next(err);
    }
  };
}
