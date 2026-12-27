import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT ?? 4000),
  storageDriver: (process.env.STORAGE_DRIVER ?? (process.env.DATABASE_URL ? 'prisma' : 'memory')) as
    | 'prisma'
    | 'memory',
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtSecret:
    process.env.JWT_SECRET ?? 'janaza-dev-secret-change-in-production-min-32-chars',
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() ?? '',
};
