import { errorHandler } from './../../Middleware/error-handeller.middleware';
import { Role } from "@prisma/client";
import { Router } from "express";
import { authenticationMiddleware, authorizationMiddleware } from "../../Middleware/authentication.middleware";
import { proofUploadMW } from "../../Middleware/upload.middleware";
import { validationMW } from "../../Middleware/validation.middleware";
import { createBrandSchema } from "./brand.schema";
import { brandOwnerController, BrandOwnerController } from "./brand-owner.controller";
import { cleanupUploadMW } from '../../Middleware/cleaneupUpload.middleware';

const brandOwnerRouter=Router()




brandOwnerRouter.post('/create-own-brand',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware(Role.BRAND_OWNER)),
    errorHandler(proofUploadMW),
    errorHandler(validationMW(createBrandSchema)),
    errorHandler(brandOwnerController.create),
    cleanupUploadMW
)












export default brandOwnerRouter