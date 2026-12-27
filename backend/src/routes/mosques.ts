import { Router } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import type { IDataRepository } from '../repositories/types.js';

const pendingMosqueSchema = z.object({
  name: z.string().trim().min(2).max(200),
  address: z.string().trim().max(400).optional().default(''),
  cityId: z.string().trim().min(1).max(64),
  coords: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
});

export function createMosquesRouter(repo: IDataRepository): Router {
  const router = Router();

  router.get('/mosques', async (req, res, next) => {
    try {
      const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const mosques = await repo.listMosques(cityId, q);
      res.json({ mosques });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/mosques/pending',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = pendingMosqueSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
          return;
        }

        const mosque = await repo.createPendingMosque({
          ...parsed.data,
          createdByUserId: req.auth!.sub,
        });

        res.status(201).json({ mosque });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/cemeteries', async (req, res, next) => {
    try {
      const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
      const cemeteries = await repo.listCemeteries(cityId);
      res.json({ cemeteries });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
