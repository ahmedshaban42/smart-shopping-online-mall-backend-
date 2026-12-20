import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

// This file replaces MediBook's src/DB/models folder: Prisma keeps the whole
// data model in prisma/schema.prisma, so one client is all the app needs.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({
        log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });

if (env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}

export const connection = async (): Promise<void> => {
    try {
        await prisma.$connect();
        console.info('Database connection succeeded');
    } catch (error) {
        console.error('Database connection failed');
        throw error;
    }
};