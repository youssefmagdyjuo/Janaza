import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { createRepository } from './repositories/index.js';
import type { IDataRepository } from './repositories/types.js';
import { createAuthRouter } from './routes/auth.js';
import { createFuneralsRouter } from './routes/funerals.js';
import { createMosquesRouter } from './routes/mosques.js';

export function createApp(repo: IDataRepository = createRepository()) {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }
        if (
          env.corsOrigins.includes('*') ||
          env.corsOrigins.includes(origin) ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:')
        ) {
          callback(null, true);
          return;
        }
        callback(new Error('CORS_NOT_ALLOWED'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '256kb' }));

  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 180,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'janaza-backend',
      storageDriver: env.storageDriver,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(repo));
  app.use('/api', createMosquesRouter(repo));
  app.use('/api', createFuneralsRouter(repo));

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'INTERNAL_SERVER_ERROR';
    if (message === 'CORS_NOT_ALLOWED') {
      res.status(403).json({ error: 'CORS_NOT_ALLOWED' });
      return;
    }
    console.error('[Janaza API Error]', err);
    res.status(500).json({ error: 'INTERNAL_SERVER_ERROR' });
  });

  return app;
}
