import z from "zod";
import { BrandStatus } from "@prisma/client";
import { paginationSchema } from "../../utils/common_validation-schema";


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
    .pipe(z.string().regex(/^\+?\d{8,15}$/, 'Send a valid phone number'
    ));

const optionalBoolean=z.union([
    z.boolean(),
    z.enum(['true',"false"]).transform((value)=>value === 'true').optional()
])

export const createBrandSchema = z.object({
    name: z.string().trim().min(2).max(60).regex(/^[\p{L}\s'’\-]+$/u, 'Brand name must be letters only'),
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

export const updateBrandSchema=z
.object({
    name: z.string().trim().min(2).max(60).regex(/^[\p{L}\s'’\-]+$/u, 'Brand name must be letters only').optional(),
    logo: httpUrl(500).optional(),
    description: z.string().trim().min(20).max(1000).optional(),
    contactPhone:phoneSchema.optional(),
    address: z.string().trim().min(5).max(300).optional(),
    city: z.string().trim().min(2).max(100).optional(),

    contactEmail: z.string().trim().email().max(120).nullish(),
    facebookUrl:facebookPageSchema.nullish(),
    instagramUrl: httpUrl(300).nullish(),
    proofFacebookUrl: facebookPageSchema.nullish(),
    resubmit:optionalBoolean
})


export const listBrandsQuerySchema = paginationSchema.extend({
    status: z.nativeEnum(BrandStatus).optional(),
    q: z.string().trim().min(1).max(60).regex(/^[\p{L}\p{N}\s'’\-]+$/u, 'Search with letters and numbers only').optional()
});


export const rejectBrandSchema = z.object({
    reason: z.string().trim().min(5).max(300),
});


export const publicBrandsQuerySchema=paginationSchema.extend({
    q: z.string().trim().min(1).max(60).optional(),
})

export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type OwnBrandsQuery=z.infer<typeof ownBrandsQuerySchema>
export type brandIdParam=z.infer<typeof brandIdParamSchema>
export type UpdateBrandInput=z.infer<typeof updateBrandSchema>
export type ListBrandsQuery =z.infer<typeof listBrandsQuerySchema>
export type RejectBrandInput = z.infer<typeof rejectBrandSchema>
export type PublicBrandsQuery = z.infer<typeof publicBrandsQuerySchema>;