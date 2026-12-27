import { Router } from 'express';
import { z } from 'zod';
import {
  AuthenticatedRequest,
  optionalAuth,
  requireAuth,
  requireModerator,
} from '../middleware/auth.js';
import type { IDataRepository } from '../repositories/types.js';
import { computeExpiresAt } from '../utils/expiry.js';

const coordsSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const createFuneralSchema = z
  .object({
    isNameHidden: z.boolean().default(false),
    deceasedName: z.string().trim().max(200).optional(),
    deceasedType: z.enum(['male', 'female', 'general']).default('male'),
    cityId: z.string().trim().min(1).max(64),
    deathDate: z.string().datetime().optional(),
    notes: z.string().trim().max(1000).optional(),
    prayerTime: z.string().datetime(),
    prayerSlot: z
      .enum(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'custom'])
      .default('custom'),
    mosqueId: z.string().trim().min(1).optional(),
    customMosqueName: z.string().trim().min(2).max(200).optional(),
    customMosqueAddress: z.string().trim().max(400).optional(),
    customMosqueCoords: coordsSchema.optional(),
    burialTime: z.string().datetime().optional(),
    cemeteryName: z.string().trim().max(200).optional(),
    cemeteryCoords: coordsSchema.optional(),
    infoSource: z.string().trim().min(2).max(240),
  })
  .refine(
    (data) => data.isNameHidden || Boolean(data.deceasedName?.trim()),
    { message: 'Deceased name is required unless name is hidden', path: ['deceasedName'] }
  )
  .refine(
    (data) =>
      Boolean(data.mosqueId) ||
      (Boolean(data.customMosqueName) && Boolean(data.customMosqueCoords)),
    { message: 'Provide mosqueId or customMosqueName + customMosqueCoords', path: ['mosqueId'] }
  );

const claimSchema = z.object({
  relationship: z.string().trim().min(2).max(140),
  note: z.string().trim().max(500).optional(),
});

const reportSchema = z.object({
  reason: z.string().trim().min(2).max(120),
  details: z.string().trim().max(500).optional(),
});

export function createFuneralsRouter(repo: IDataRepository): Router {
  const router = Router();
  const paramId = (raw: string | string[] | undefined): string =>
    Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '');

  // Active funerals (auto-excludes expired & deleted notices)
  router.get('/funerals', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
      const date = typeof req.query.date === 'string' ? req.query.date : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const includeExpired = req.query.includeExpired === 'true';

      const notices = await repo.listFunerals({
        cityId,
        date,
        q,
        includeExpired,
        currentUserId: req.auth?.sub,
      });

      res.json({ notices });
    } catch (err) {
      next(err);
    }
  });

  // Current user's notices (published, deleted, and expired archive)
  router.get('/funerals/mine', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const notices = await repo.listUserFunerals(req.auth!.sub);
      res.json({ notices });
    } catch (err) {
      next(err);
    }
  });

  // Non-blocking soft duplicate check at same mosque & ±90 minute slot
  router.get(
    '/funerals/check-duplicate',
    optionalAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const mosqueId =
          typeof req.query.mosqueId === 'string' ? req.query.mosqueId : undefined;
        const customMosqueName =
          typeof req.query.customMosqueName === 'string'
            ? req.query.customMosqueName
            : undefined;
        const prayerTimeRaw =
          typeof req.query.prayerTime === 'string' ? req.query.prayerTime : '';

        const prayerTime = new Date(prayerTimeRaw);
        if (!prayerTimeRaw || Number.isNaN(prayerTime.getTime())) {
          res.status(400).json({ error: 'INVALID_PRAYER_TIME' });
          return;
        }

        const matchingNotices = await repo.checkSoftDuplicate({
          mosqueId,
          customMosqueName,
          prayerTime,
          currentUserId: req.auth?.sub,
        });

        res.json({
          hasPotentialDuplicate: matchingNotices.length > 0,
          matchingNotices,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/funerals/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const notice = await repo.getFuneralById(paramId(req.params.id), req.auth?.sub);
      if (!notice) {
        res.status(404).json({ error: 'NOTICE_NOT_FOUND' });
        return;
      }
      res.json({ notice });
    } catch (err) {
      next(err);
    }
  });

  router.post('/funerals', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const parsed = createFuneralSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
        return;
      }

      const data = parsed.data;
      let mosqueId = data.mosqueId;
      let createdMosque = undefined;

      if (mosqueId) {
        const found = await repo.getMosqueById(mosqueId);
        if (!found) {
          res.status(404).json({ error: 'MOSQUE_NOT_FOUND' });
          return;
        }
      } else {
        createdMosque = await repo.createPendingMosque({
          name: data.customMosqueName!,
          address: data.customMosqueAddress ?? '',
          cityId: data.cityId,
          coords: data.customMosqueCoords!,
          createdByUserId: req.auth!.sub,
        });
        mosqueId = createdMosque.id;
      }

      const prayerTime = new Date(data.prayerTime);
      const burialTime = data.burialTime ? new Date(data.burialTime) : undefined;
      const expiresAt = computeExpiresAt(prayerTime, burialTime);

      const notice = await repo.createFuneral({
        isNameHidden: data.isNameHidden,
        deceasedName: data.isNameHidden ? undefined : data.deceasedName,
        deceasedType: data.deceasedType,
        cityId: data.cityId,
        deathDate: data.deathDate ? new Date(data.deathDate) : undefined,
        notes: data.notes,
        prayerTime,
        prayerSlot: data.prayerSlot,
        mosqueId,
        burialTime,
        cemeteryName: data.cemeteryName,
        cemeteryCoords: data.cemeteryCoords,
        infoSource: data.infoSource,
        expiresAt,
        createdByUserId: req.auth!.sub,
      });

      res.status(201).json({ notice, createdMosque });
    } catch (err) {
      next(err);
    }
  });

  router.delete(
    '/funerals/:id',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const notice = await repo.softDeleteFuneral(paramId(req.params.id), req.auth!.sub);
        if (!notice) {
          res.status(404).json({ error: 'NOTICE_NOT_FOUND_OR_FORBIDDEN' });
          return;
        }
        res.json({ notice });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/funerals/:id/confirm',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const notice = await repo.toggleConfirmFuneral(paramId(req.params.id), req.auth!.sub);
        if (!notice) {
          res.status(404).json({ error: 'NOTICE_NOT_FOUND' });
          return;
        }
        res.json({ notice });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/funerals/:id/claim',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = claimSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'VALIDATION_ERROR' });
          return;
        }
        const result = await repo.claimFuneral(
          paramId(req.params.id),
          req.auth!.sub,
          parsed.data.relationship,
          parsed.data.note
        );
        if (!result) {
          res.status(404).json({ error: 'NOTICE_NOT_FOUND' });
          return;
        }
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/funerals/:id/report',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = reportSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'VALIDATION_ERROR' });
          return;
        }
        const result = await repo.reportFuneral(
          paramId(req.params.id),
          req.auth!.sub,
          parsed.data.reason,
          parsed.data.details
        );
        if (!result) {
          res.status(404).json({ error: 'NOTICE_NOT_FOUND' });
          return;
        }
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin/Moderator-only moderation queue exposing private infoSource for reported notices
  router.get(
    '/moderation/reports',
    requireAuth,
    requireModerator,
    async (_req, res, next) => {
      try {
        const reports = await repo.listModerationReports();
        res.json({ reports });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
