import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { AuthController } from './controllers/authController.js';
import { CharacterController } from './controllers/characterController.js';
import { HealthController } from './controllers/healthController.js';
import { RulesController } from './controllers/rulesController.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorHandler } from './middleware/errorHandler.js';
import {
  InMemoryCharacterRepository,
  type ICharacterRepository,
} from './repositories/characterRepository.js';
import { JsonRulesRepository, type IRulesRepository } from './repositories/rulesRepository.js';
import { InMemoryUserRepository, type IUserRepository } from './repositories/userRepository.js';
import { AuthService } from './services/authService.js';
import { CharacterService } from './services/characterService.js';
import { HealthService } from './services/healthService.js';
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
  characterRepo?: ICharacterRepository;
}

export function createApp(deps: AppDependencies = {}): Express {
  const app = express();

  app.use(
    cors({
      origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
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

  const userRepo = deps.userRepo ?? new InMemoryUserRepository();
  const useMockOAuth = process.env.OAUTH_MOCK_ENABLED === 'true' || !process.env.GOOGLE_CLIENT_ID;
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

  const characterRepo = deps.characterRepo ?? new InMemoryCharacterRepository();
  const characterService = new CharacterService(characterRepo, rulesRepo);
  const characterController = new CharacterController(characterService, requireAuth);
  app.use('/api/characters', characterController.router);

  app.use(errorHandler);
  return app;
}
