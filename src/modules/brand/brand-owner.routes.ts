import { errorHandler } from './../../Middleware/error-handeller.middleware';
import { Role } from "@prisma/client";
import { Router } from "express";
import { authenticationMiddleware, authorizationMiddleware } from "../../Middleware/authentication.middleware";
import { proofUploadMW } from "../../Middleware/upload.middleware";
import { validationMW } from "../../Middleware/validation.middleware";
import { createBrandSchema } from "./brand.schema";
import { brandOwnerController, BrandOwnerController } from "./brand-owner.controller";
import { cleanupUploadMW } from '../../Middleware/cleaneupUpload.middleware';
import { rateLimit } from 'express-rate-limit';

const uploadLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'TOO_MANY_UPLOADS', message: 'Too many uploads, try again later' } },
})
const brandOwnerRouter=Router()




brandOwnerRouter.post('/create-own-brand',
    authenticationMiddleware(),
    authorizationMiddleware(Role.BRAND_OWNER),
    uploadLimit,
    proofUploadMW,
    validationMW(createBrandSchema),
    brandOwnerController.create,
    cleanupUploadMW
)












export default brandOwnerRouter