import { loginUserSchema, registerUserSchema } from '@magpies-hoard/domain';
import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import { SESSION_COOKIE_NAME, type AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateRequest.js';
import type { IAuthService } from '../services/authService.js';

const OAUTH_STATE_COOKIE = 'mh_oauth_state';

export class AuthController {
  public readonly router: Router;
  private readonly authService: IAuthService;

  public constructor(authService: IAuthService, requireAuth: RequestHandler) {
    this.authService = authService;
    this.router = Router();

    this.router.post('/register', validateBody(registerUserSchema), this.register);
    this.router.post('/login', validateBody(loginUserSchema), this.login);
    this.router.post('/logout', this.logout);
    this.router.get('/me', requireAuth, this.me);
    this.router.get('/oauth/:provider', this.initiateOAuth);
    this.router.get('/oauth/:provider/callback', this.handleOAuthCallback);
  }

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
