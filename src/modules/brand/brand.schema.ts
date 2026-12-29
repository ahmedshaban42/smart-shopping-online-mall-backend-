import z from "zod";
import { BrandStatus } from "@prisma/client";
const parseUrl = (value: string): URL | null => {
    try {
        return new URL(value);
    } catch {
        return null;
    }
};


const httpUrl = (max: number) =>
    z.string()
        .trim()
        .max(max)
        .url()
        .refine(
            (value) => ['http:', 'https:'].includes(parseUrl(value)?.protocol ?? ''),
            'Link must start with http:// or https://'
        );

export const facebookPageSchema = httpUrl(300).refine((value) => {
    const url = parseUrl(value);
    if (!url) return false;
    const isFacebook = url.hostname === 'facebook.com' || url.hostname.endsWith('.facebook.com');
    return isFacebook && url.pathname !== '/';
}, 'Send a facebook.com page link');


const phoneSchema = z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s\-()]/g, ''))
    .pipe(z.string().regex(/^\+?\d{8,15}$/, 'Send a valid phone number'));



export const createBrandSchema = z.object({
    name: z.string().trim().min(2).max(60),
    logo: httpUrl(500), // هيتشال في خطوة اللوجو
    description: z.string().trim().min(20).max(1000),
    contactPhone:phoneSchema,
    address: z.string().trim().min(5).max(300),
    city: z.string().trim().min(2).max(100),

    contactEmail: z.string().trim().email().max(120).optional(),
    facebookUrl: facebookPageSchema.optional(),
    instagramUrl: httpUrl(300).optional(),
    proofFacebookUrl: facebookPageSchema.optional(),
});

export const ownBrandsQuerySchema=z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z.nativeEnum(BrandStatus).optional(),
})

export const brandIdParamSchema = z.object({ brandId: z.string().uuid() })

export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type OwnBrandsQuery=z.infer<typeof ownBrandsQuerySchema>
export type brandIdParam=z.infer<typeof brandIdParamSchema>