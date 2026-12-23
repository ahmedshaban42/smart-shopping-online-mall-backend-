import { config } from 'dotenv';
import { z } from 'zod';

config();

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATABASE_URL: z.string().min(1),
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
    JWT_ACCESS_TTL_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    CORS_ORIGINS: z.string().default('*'),
    AUTH_RATE_LIMIT: z.coerce.number().int().min(1).max(10_000).default(20),
    SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),

});

const parsed = envSchema.safeParse(process.env);// بيختبر البروسيسس دون اي ان في علي السكيما اشوف القيم مطابقه للسكيما ولا لا وبترجع ترو او فولس 

if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    console.error(`Invalid environment configuration:\n- ${problems.join('\n- ')}`);
    process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;