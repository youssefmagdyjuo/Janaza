import { env } from '../config/env.js';
import { MemoryRepository } from './memoryRepository.js';
import { PrismaRepository } from './prismaRepository.js';
import type { IDataRepository } from './types.js';

export function createRepository(
  driver: 'prisma' | 'memory' = env.storageDriver
): IDataRepository {
  if (driver === 'prisma') {
    return new PrismaRepository();
  }
  return new MemoryRepository();
}
