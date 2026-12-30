import { Role } from "@prisma/client";
import { Router } from "express";
import { authenticationMiddleware, authorizationMiddleware } from "../../Middleware/authentication.middleware";
import { proofUploadMW } from "../../Middleware/upload.middleware";
import { validationMW } from "../../Middleware/validation.middleware";
import { brandIdParamSchema, createBrandSchema, updateBrandSchema} from "./brand.schema";
import { brandOwnerController } from "./brand-owner.controller";
import { cleanupUploadMW } from '../../Middleware/cleaneupUpload.middleware';
import { rateLimit } from 'express-rate-limit';
import { ownedBrandMiddleware } from "../../Middleware/brand-owner.middleware";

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

brandOwnerRouter.get(
    '/get-own-brands',
    authenticationMiddleware(),
    authorizationMiddleware(Role.BRAND_OWNER),
    brandOwnerController.listBrands
)


brandOwnerRouter.get(
    '/own-Brand/:brandId',
    authenticationMiddleware(),
    authorizationMiddleware(Role.BRAND_OWNER),
    validationMW(brandIdParamSchema,'params'),
    ownedBrandMiddleware(),
    brandOwnerController.getMybrand
)




brandOwnerRouter.patch(
    '/update-own-Brand/:brandId',
    authenticationMiddleware(),
    authorizationMiddleware(Role.BRAND_OWNER),
    ownedBrandMiddleware(),
    uploadLimit,
    proofUploadMW,
    validationMW(updateBrandSchema),
    brandOwnerController.updateBrand,
    cleanupUploadMW
)




export default brandOwnerRouter