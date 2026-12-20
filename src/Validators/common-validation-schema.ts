import { z } from 'zod';

export const paginationSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const uuidSchema = z.string().uuid();

export const idParamSchema = z.object({ id: z.string().uuid() });

export const brandSlugParamSchema = z.object({ brandSlug: z.string().min(1).max(80) });

export const brandProductParamSchema = z.object({
    brandSlug: z.string().min(1).max(80),
    productSlug: z.string().min(1).max(80),
});

export type Pagination = z.infer<typeof paginationSchema>;