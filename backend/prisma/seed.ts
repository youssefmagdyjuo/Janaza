import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  buildSeedFunerals,
  SEED_CEMETERIES,
  SEED_MOSQUES,
} from '../src/data/egyptSeed.js';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Janaza@2026', 10);

  const seedUser = await prisma.user.upsert({
    where: { email: 'community@janaza.app' },
    update: {},
    create: {
      id: 'usr_community_seed',
      email: 'community@janaza.app',
      displayName: 'فريق مجتمع جنازة',
      passwordHash,
      role: 'USER',
      provider: 'EMAIL',
      notifEnabled: true,
      notifRadiusKm: 5,
      notifCityIds: ['alexandria'],
    },
  });

  for (const m of SEED_MOSQUES) {
    await prisma.mosque.upsert({
      where: { id: m.id },
      update: {},
      create: m,
    });
  }

  for (const c of SEED_CEMETERIES) {
    await prisma.cemetery.upsert({
      where: { id: c.id },
      update: {},
      create: c,
    });
  }

  const seedFunerals = buildSeedFunerals(new Date(), seedUser.id);
  for (const fn of seedFunerals) {
    await prisma.funeralNotice.upsert({
      where: { id: fn.id },
      update: {},
      create: fn,
    });
  }

  console.log(
    `Seeded ${SEED_MOSQUES.length} mosques, ${SEED_CEMETERIES.length} cemeteries, and ${seedFunerals.length} sample notices.`
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
