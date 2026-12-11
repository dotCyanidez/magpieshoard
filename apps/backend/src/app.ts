import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { HealthController } from './controllers/healthController.js';
import { errorHandler } from './middleware/errorHandler.js';
import { HealthService } from './services/healthService.js';
import { mountSwaggerUi } from './swagger/setupSwagger.js';

export function createApp(): Express {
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

  app.use(errorHandler);
  return app;
}
