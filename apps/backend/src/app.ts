import crypto from 'node:crypto';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { AuthController } from './controllers/authController.js';
import { CampaignController } from './controllers/campaignController.js';
import { CharacterController } from './controllers/characterController.js';
import { HealthController } from './controllers/healthController.js';
import { HomebrewController } from './controllers/homebrewController.js';
import { RulesController } from './controllers/rulesController.js';
import {
  DEMO_USER_DISPLAY_NAME,
  DEMO_USER_EMAIL,
  DEMO_USER_ID,
  DEMO_USER_PASSWORD,
} from './db/seed/demoCharacter.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import {
  InMemoryCampaignRepository,
  type ICampaignRepository,
} from './repositories/campaignRepository.js';
import {
  InMemoryCharacterRepository,
  type ICharacterRepository,
} from './repositories/characterRepository.js';
import {
  InMemoryHomebrewRepository,
  type IHomebrewRepository,
} from './repositories/homebrewRepository.js';
import { JsonRulesRepository, type IRulesRepository } from './repositories/rulesRepository.js';
import {
  InMemoryUserRepository,
  type IUserRepository,
  type UserRecord,
} from './repositories/userRepository.js';
import { AuthService } from './services/authService.js';
import { CampaignService } from './services/campaignService.js';
import { CharacterService } from './services/characterService.js';
import { HealthService } from './services/healthService.js';
import { HomebrewService } from './services/homebrewService.js';
import {
  GoogleOAuthProviderClient,
  MockOAuthProviderClient,
  type IOAuthProviderClient,
} from './services/oauthProvider.js';
import { RulesService } from './services/rulesService.js';
import { mountSwaggerUi } from './swagger/setupSwagger.js';

export interface AppDependencies {
  userRepo?: IUserRepository;
  oauthClient?: IOAuthProviderClient;
  rulesRepo?: IRulesRepository;
  homebrewRepo?: IHomebrewRepository;
  characterRepo?: ICharacterRepository;
  campaignRepo?: ICampaignRepository;
}

export function createDemoUserRecord(): UserRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(DEMO_USER_PASSWORD, salt, 64).toString('hex');
  return {
    id: DEMO_USER_ID,
    email: DEMO_USER_EMAIL,
    displayName: DEMO_USER_DISPLAY_NAME,
    passwordHash: `${salt}:${derivedKey}`,
    createdAt: new Date('2026-12-12T08:00:00.000Z'),
  };
}

export function shouldSeedDemoData(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.ENABLE_DEMO_SEED === 'true';
}

export function createApp(deps: AppDependencies = {}): Express {
  const app = express();

  const allowedOrigin = (process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173').replace(
    /\/+$/,
    '',
  );
  app.use(
    cors({
      origin: allowedOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  mountSwaggerUi(app);

  // Composition Root (SOLID Dependency Inversion)
  const healthService = new HealthService();
  const healthController = new HealthController(healthService);
  app.use('/api', healthController.router);

  const seedDemo = shouldSeedDemoData();
  const userRepo =
    deps.userRepo ?? new InMemoryUserRepository(seedDemo ? [createDemoUserRecord()] : []);
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd && process.env.OAUTH_MOCK_ENABLED === 'true') {
    throw new Error('OAUTH_MOCK_ENABLED=true is forbidden when NODE_ENV=production.');
  }
  const useMockOAuth =
    !isProd && (process.env.OAUTH_MOCK_ENABLED === 'true' || !process.env.GOOGLE_CLIENT_ID);
  const oauthClient =
    deps.oauthClient ??
    (useMockOAuth
      ? new MockOAuthProviderClient()
      : new GoogleOAuthProviderClient(
          process.env.GOOGLE_CLIENT_ID ?? '',
          process.env.GOOGLE_CLIENT_SECRET ?? '',
          process.env.GOOGLE_CALLBACK_URL ?? 'http://localhost:3001/api/auth/oauth/google/callback',
        ));

  const authService = new AuthService(userRepo, oauthClient);
  const requireAuth = createAuthMiddleware(authService);
  const authController = new AuthController(authService, requireAuth);
  app.use('/api/auth', authController.router);

  const rulesRepo = deps.rulesRepo ?? new JsonRulesRepository();
  const rulesService = new RulesService(rulesRepo);
  const rulesController = new RulesController(rulesService);
  app.use('/api/rules', rulesController.router);

  const homebrewRepo = deps.homebrewRepo ?? new InMemoryHomebrewRepository();
  const homebrewService = new HomebrewService(homebrewRepo);
  const homebrewController = new HomebrewController(homebrewService, requireAuth);
  app.use('/api/homebrew', homebrewController.router);

  const campaignRepo = deps.campaignRepo ?? new InMemoryCampaignRepository();
  const characterRepo =
    deps.characterRepo ?? new InMemoryCharacterRepository(seedDemo ? undefined : []);
  const characterService = new CharacterService(
    characterRepo,
    rulesRepo,
    homebrewRepo,
    undefined,
    undefined,
    undefined,
    campaignRepo,
    userRepo,
  );
  const characterController = new CharacterController(characterService, requireAuth);
  app.use('/api/characters', characterController.router);

  const campaignService = new CampaignService(
    campaignRepo,
    characterRepo,
    userRepo,
    rulesRepo,
    homebrewRepo,
  );
  const campaignController = new CampaignController(campaignService, authService, requireAuth);
  app.use('/api/campaigns', campaignController.router);

  app.use(errorHandler);
  return app;
}
