import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticationMiddleware,authorizationMiddleware } from "../../Middleware/authentication.middleware";
import { validationMW } from "../../Middleware/validation.middleware";
import { listBrandsQuerySchema , rejectBrandSchema } from "./brand.schema";
import { brandAdminController } from "./brand-admin.controller";
import { idParamSchema } from "../../utils/common_validation-schema";

const brandAdminRouter =Router()





brandAdminRouter.get(
    '/get-all-brands',
    authenticationMiddleware(),
    authorizationMiddleware(Role.ADMIN),
    validationMW(listBrandsQuerySchema,'query'),
    brandAdminController.listBrands
)


brandAdminRouter.post(
    '/approve-admin-brand/:id',
    authenticationMiddleware(),
    authorizationMiddleware(Role.ADMIN),
    validationMW(idParamSchema ,'params'),
    brandAdminController.approve
)



brandAdminRouter.post(
    '/reject-admin-brand/:id',
    authenticationMiddleware(),
    authorizationMiddleware(Role.ADMIN),
    validationMW(idParamSchema ,'params'),
    validationMW(rejectBrandSchema, 'body'),
    brandAdminController.reject
)



export default brandAdminRouter