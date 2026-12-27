import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  AuthenticatedRequest,
  requireAuth,
  signAccessToken,
} from '../middleware/auth.js';
import type { IDataRepository } from '../repositories/types.js';

const registerSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(6).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const googleLoginSchema = z.object({
  idToken: z.string().min(10),
});

const prefsSchema = z.object({
  enabled: z.boolean(),
  cityIds: z.array(z.string().min(1)).min(1).max(20),
  radiusKm: z.union([z.literal(2), z.literal(5), z.literal(10)]),
});

export function createAuthRouter(repo: IDataRepository): Router {
  const router = Router();
  const googleClient = new OAuth2Client(env.googleClientId || undefined);

  router.post('/register', async (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
        return;
      }

      const existing = await repo.findUserByEmail(parsed.data.email);
      if (existing) {
        res.status(409).json({ error: 'EMAIL_ALREADY_EXISTS' });
        return;
      }

      const passwordHash = await bcrypt.hash(parsed.data.password, 10);
      const user = await repo.createEmailUser({
        displayName: parsed.data.displayName,
        email: parsed.data.email,
        passwordHash,
      });

      const token = signAccessToken({
        sub: user.id,
        email: user.email,
        role: user.role,
      });

      res.status(201).json({ token, user });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'VALIDATION_ERROR' });
        return;
      }

      const record = await repo.findUserByEmail(parsed.data.email);
      if (!record || !record.passwordHash) {
        res.status(401).json({ error: 'INVALID_CREDENTIALS' });
        return;
      }

      const ok = await bcrypt.compare(parsed.data.password, record.passwordHash);
      if (!ok) {
        res.status(401).json({ error: 'INVALID_CREDENTIALS' });
        return;
      }

      const token = signAccessToken({
        sub: record.user.id,
        email: record.user.email,
        role: record.user.role,
      });

      res.json({ token, user: record.user });
    } catch (err) {
      next(err);
    }
  });

  router.post('/google', async (req, res, next) => {
    try {
      const parsed = googleLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'VALIDATION_ERROR' });
        return;
      }

      if (!env.googleClientId) {
        res.status(503).json({
          error: 'GOOGLE_AUTH_NOT_CONFIGURED',
          message: 'Set GOOGLE_CLIENT_ID in backend/.env to verify Google ID tokens.',
        });
        return;
      }

      const ticket = await googleClient.verifyIdToken({
        idToken: parsed.data.idToken,
        audience: env.googleClientId,
      });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email) {
        res.status(401).json({ error: 'INVALID_GOOGLE_TOKEN' });
        return;
      }

      const user = await repo.upsertGoogleUser({
        googleId: payload.sub,
        email: payload.email,
        displayName: payload.name ?? payload.email.split('@')[0] ?? 'Janaza User',
        avatarUrl: payload.picture,
      });

      const token = signAccessToken({
        sub: user.id,
        email: user.email,
        role: user.role,
      });

      res.json({ token, user });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const user = await repo.findUserById(req.auth!.sub);
      if (!user) {
        res.status(404).json({ error: 'USER_NOT_FOUND' });
        return;
      }
      res.json({ user });
    } catch (err) {
      next(err);
    }
  });

  router.patch(
    '/preferences',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const parsed = prefsSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: 'VALIDATION_ERROR' });
          return;
        }
        const user = await repo.updateNotificationPrefs(req.auth!.sub, parsed.data);
        if (!user) {
          res.status(404).json({ error: 'USER_NOT_FOUND' });
          return;
        }
        res.json({ user });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/account',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const deleted = await repo.deleteUser(req.auth!.sub);
        if (!deleted) {
          res.status(404).json({ error: 'USER_NOT_FOUND' });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
