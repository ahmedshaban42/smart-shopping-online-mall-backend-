import {z}from "zod"


export const accountTypeSchema=z.enum(['CUSTOMER',"BRAND_OWNER"]).default ('CUSTOMER')

export const registerSchema=z.object({
    name:z.string().trim().min(2).max(80),
    email:z.string().trim().toLowerCase().email(),
    password:z.string().min(8,'password must be at least 8 chraracters').max(71),
    accountType:accountTypeSchema
})

export const verifyEmailSchema = z.object({
    email: z.string().trim().toLowerCase().email(),
    code: z.string().regex(/^\d{6}$/, 'The code is 6 digits'),
});

export const resendCodeSchema = z.object({
    email: z.string().trim().toLowerCase().email(),
});

export const loginSchema = z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1, 'Password is required'),
});

export const refreshSchema = z.object({
    refreshToken: z.string().min(20),
});

export type RegisterInput=z.infer<typeof registerSchema>
export type VerifyEmailInput=z.infer<typeof verifyEmailSchema>
export type LoginInput=z.infer<typeof loginSchema>