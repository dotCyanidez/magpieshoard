import { loginUserSchema, registerUserSchema } from '@magpies-hoard/domain';
import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { SESSION_COOKIE_NAME, type AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { HttpError } from '../middleware/errorHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import type { IAuthService } from '../services/authService.js';

const OAUTH_STATE_COOKIE = 'mh_oauth_state';

export class AuthController {
  public readonly router: Router;
  private readonly authService: IAuthService;

  public constructor(authService: IAuthService, requireAuth: RequestHandler) {
    this.authService = authService;
    this.router = Router();

    this.router.post(
      '/register',
      this.requireCookieConsent,
      validateBody(registerUserSchema),
      this.register,
    );
    this.router.post(
      '/login',
      this.requireCookieConsent,
      validateBody(loginUserSchema),
      this.login,
    );
    this.router.post('/logout', this.logout);
    this.router.get('/me', this.requireCookieConsent, requireAuth, this.me);
    this.router.get('/oauth/:provider', this.requireCookieConsent, this.initiateOAuth);
    this.router.get(
      '/oauth/:provider/callback',
      this.requireCookieConsent,
      this.handleOAuthCallback,
    );
  }

  private readonly requireCookieConsent = (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void => {
    const rawHeader = req.headers['x-cookie-consent'];
    const headerValue = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    const normalizedHeader =
      typeof headerValue === 'string' ? headerValue.trim().toLowerCase() : '';
    const rawQuery = typeof req.query.cookieConsent === 'string' ? req.query.cookieConsent : '';
    const normalizedQuery = rawQuery.trim().toLowerCase();

    if (
      normalizedHeader === 'declined' ||
      normalizedHeader === 'false' ||
      normalizedQuery === 'declined' ||
      normalizedQuery === 'false'
    ) {
      next(
        new HttpError(403, 'Cookie consent is required to sign in, register, or use Google OAuth.'),
      );
      return;
    }

    next();
  };

  private setSessionCookie(res: Response, token: string): void {
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  private readonly register = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { email, password, displayName } = req.body as {
        email: string;
        password: string;
        displayName?: string;
      };
      const result = await this.authService.register(email, password, displayName);
      this.setSessionCookie(res, result.token);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

  private readonly login = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { email, password } = req.body as { email: string; password: string };
      const result = await this.authService.login(email, password);
      this.setSessionCookie(res, result.token);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  };

  private readonly logout = (_req: Request, res: Response): void => {
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
    });
    res.clearCookie(OAUTH_STATE_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/api/auth/oauth',
    });
    res.status(204).send();
  };

  private readonly me = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const user = await this.authService.getMe(req.authUserId ?? '');
      res.status(200).json(user);
    } catch (err) {
      next(err);
    }
  };

  private readonly initiateOAuth = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const provider = String(req.params.provider ?? '');
      const returnTo = typeof req.query.returnTo === 'string' ? req.query.returnTo : undefined;
      const { redirectUrl, signedStateCookie } = this.authService.initiateOAuth(provider, returnTo);

      res.cookie(OAUTH_STATE_COOKIE, signedStateCookie, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/api/auth/oauth',
        maxAge: 10 * 60 * 1000,
      });

      res.redirect(302, redirectUrl);
    } catch (err) {
      next(err);
    }
  };

  private readonly handleOAuthCallback = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const provider = String(req.params.provider ?? '');
      const code = typeof req.query.code === 'string' ? req.query.code : undefined;
      const state = typeof req.query.state === 'string' ? req.query.state : undefined;
      const signedStateCookie =
        typeof req.cookies?.[OAUTH_STATE_COOKIE] === 'string'
          ? req.cookies[OAUTH_STATE_COOKIE]
          : undefined;

      const { auth, returnTo } = await this.authService.handleOAuthCallback(
        provider,
        code,
        state,
        signedStateCookie,
      );

      res.clearCookie(OAUTH_STATE_COOKIE, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/api/auth/oauth',
      });
      this.setSessionCookie(res, auth.token);

      const frontendOrigin = (process.env.FRONTEND_ORIGIN ?? '').replace(/\/$/, '');
      const target = frontendOrigin ? `${frontendOrigin}${returnTo}` : returnTo;
      res.redirect(302, target);
    } catch (err) {
      res.clearCookie(OAUTH_STATE_COOKIE, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/api/auth/oauth',
      });
      next(err);
    }
  };
}
