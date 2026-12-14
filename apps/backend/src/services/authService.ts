import crypto from 'node:crypto';
import { promisify } from 'node:util';
import type { AuthResponse, UserDto } from '@magpies-hoard/domain';
import jwt from 'jsonwebtoken';
import { HttpError } from '../middleware/errorHandler.js';
import type { IUserRepository, UserRecord } from '../repositories/userRepository.js';
import type { IOAuthProviderClient } from './oauthProvider.js';

const scryptAsync = promisify(crypto.scrypt);

export interface OAuthPendingState {
  state: string;
  codeVerifier: string;
  returnTo: string;
  provider: 'google';
}

export interface IAuthService {
  register(email: string, password: string, displayName?: string): Promise<AuthResponse>;
  login(email: string, password: string): Promise<AuthResponse>;
  getMe(userId: string): Promise<UserDto>;
  verifyToken(token: string): string;
  initiateOAuth(
    provider: string,
    returnTo?: string,
  ): { redirectUrl: string; signedStateCookie: string };
  handleOAuthCallback(
    provider: string,
    code: string | undefined,
    state: string | undefined,
    signedStateCookie: string | undefined,
  ): Promise<{ auth: AuthResponse; returnTo: string }>;
}

export class AuthService implements IAuthService {
  private readonly userRepo: IUserRepository;
  private readonly oauthClient: IOAuthProviderClient;
  private readonly jwtSecret: string;

  public constructor(
    userRepo: IUserRepository,
    oauthClient: IOAuthProviderClient,
    jwtSecret = process.env.JWT_SECRET ?? 'dev-local-jwt-secret',
  ) {
    if (
      process.env.NODE_ENV === 'production' &&
      (!jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('dev-local-jwt-secret'))
    ) {
      throw new Error(
        'JWT_SECRET must be set to a strong secret (>= 32 chars) when NODE_ENV=production.',
      );
    }
    this.userRepo = userRepo;
    this.oauthClient = oauthClient;
    this.jwtSecret = jwtSecret;
  }

  public async register(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<AuthResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmail(normalizedEmail);
    if (existing) {
      throw new HttpError(409, 'Email is already registered');
    }

    const passwordHash = await this.hashPassword(password);
    const created = await this.userRepo.create({
      email: normalizedEmail,
      displayName: displayName?.trim() || null,
      passwordHash,
    });

    const user = await this.toUserDto(created);
    const token = this.signSessionToken(created.id);
    return { user, token };
  }

  public async login(email: string, password: string): Promise<AuthResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.userRepo.findByEmail(normalizedEmail);
    if (!existing) {
      throw new HttpError(401, 'Invalid email or password');
    }

    if (!existing.passwordHash) {
      throw new HttpError(401, 'OAUTH_ONLY_ACCOUNT');
    }

    const valid = await this.verifyPassword(password, existing.passwordHash);
    if (!valid) {
      throw new HttpError(401, 'Invalid email or password');
    }

    const user = await this.toUserDto(existing);
    const token = this.signSessionToken(existing.id);
    return { user, token };
  }

  public async getMe(userId: string): Promise<UserDto> {
    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      throw new HttpError(401, 'Not authenticated');
    }
    return this.toUserDto(existing);
  }

  public verifyToken(token: string): string {
    try {
      const payload = jwt.verify(token, this.jwtSecret, { algorithms: ['HS256'] }) as {
        sub?: string;
        typ?: string;
      };
      if (!payload.sub || (payload.typ !== undefined && payload.typ !== 'session')) {
        throw new HttpError(401, 'Invalid session token');
      }
      return payload.sub;
    } catch {
      throw new HttpError(401, 'Invalid or expired session token');
    }
  }

  public initiateOAuth(
    provider: string,
    returnTo?: string,
  ): { redirectUrl: string; signedStateCookie: string } {
    if (provider !== 'google') {
      throw new HttpError(400, `Unsupported OAuth provider: ${provider}`);
    }

    const safeReturnTo = this.validateReturnTo(returnTo);
    const state = crypto.randomBytes(24).toString('base64url');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

    const pending: OAuthPendingState = {
      state,
      codeVerifier,
      returnTo: safeReturnTo,
      provider: 'google',
    };

    const signedStateCookie = jwt.sign({ ...pending, typ: 'oauth_state' }, this.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '10m',
    });
    const redirectUrl = this.oauthClient.buildAuthorizationUrl({
      provider: 'google',
      state,
      codeChallenge,
    });

    return { redirectUrl, signedStateCookie };
  }

  public async handleOAuthCallback(
    provider: string,
    code: string | undefined,
    state: string | undefined,
    signedStateCookie: string | undefined,
  ): Promise<{ auth: AuthResponse; returnTo: string }> {
    if (provider !== 'google') {
      throw new HttpError(400, `Unsupported OAuth provider: ${provider}`);
    }

    if (!code || !state || !signedStateCookie) {
      throw new HttpError(400, 'Missing OAuth callback parameters or state cookie');
    }

    let pending: OAuthPendingState & { typ?: string };
    try {
      pending = jwt.verify(signedStateCookie, this.jwtSecret, {
        algorithms: ['HS256'],
      }) as OAuthPendingState & { typ?: string };
    } catch {
      throw new HttpError(400, 'Invalid or expired OAuth state');
    }

    if (pending.typ !== undefined && pending.typ !== 'oauth_state') {
      throw new HttpError(400, 'Invalid OAuth state token');
    }

    if (pending.provider !== 'google' || pending.state !== state) {
      throw new HttpError(400, 'OAuth CSRF state mismatch');
    }

    const profile = await this.oauthClient.exchangeCodeForProfile({
      provider: 'google',
      code,
      codeVerifier: pending.codeVerifier,
    });

    let userRecord = await this.userRepo.findByOAuthAccount(
      profile.provider,
      profile.providerAccountId,
    );

    if (!userRecord && profile.emailVerified) {
      userRecord = await this.userRepo.findByEmail(profile.email);
      if (userRecord) {
        await this.userRepo.linkOAuthAccount(
          userRecord.id,
          profile.provider,
          profile.providerAccountId,
        );
      }
    }

    if (!userRecord) {
      const emailCollision = await this.userRepo.findByEmail(profile.email);
      if (emailCollision) {
        throw new HttpError(
          409,
          'An account with this email already exists. Verify your OAuth email or sign in with password.',
        );
      }
      userRecord = await this.userRepo.create({
        email: profile.email,
        displayName: profile.displayName,
        passwordHash: null,
      });
      await this.userRepo.linkOAuthAccount(
        userRecord.id,
        profile.provider,
        profile.providerAccountId,
      );
    }

    const user = await this.toUserDto(userRecord);
    const token = this.signSessionToken(userRecord.id);
    return {
      auth: { user, token },
      returnTo: pending.returnTo,
    };
  }

  private validateReturnTo(returnTo?: string): string {
    if (!returnTo) return '/characters';
    // Prevent open redirects: must be a relative path starting with single '/' and no backslashes
    if (
      !returnTo.startsWith('/') ||
      returnTo.startsWith('//') ||
      returnTo.includes('://') ||
      returnTo.includes('\\') ||
      /[\r\n]/.test(returnTo)
    ) {
      throw new HttpError(400, 'Invalid returnTo path');
    }
    return returnTo;
  }

  private signSessionToken(userId: string): string {
    return jwt.sign({ sub: userId, typ: 'session' }, this.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: '7d',
    });
  }

  private async toUserDto(record: UserRecord): Promise<UserDto> {
    const linkedProviders = await this.userRepo.getLinkedProviders(record.id);
    return {
      id: record.id,
      email: record.email,
      displayName: record.displayName,
      linkedProviders,
      createdAt: record.createdAt.toISOString(),
    };
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${salt}:${derivedKey.toString('hex')}`;
  }

  private async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;
    const expectedKey = Buffer.from(keyHex, 'hex');
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
    if (expectedKey.length !== derivedKey.length) return false;
    return crypto.timingSafeEqual(expectedKey, derivedKey);
  }
}
