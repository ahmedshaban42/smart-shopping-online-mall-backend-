
import {Request,Response, NextFunction } from "express";
import { listBrandsQuerySchema } from "./brand.schema";
import { brandService } from "./brand.service";
import { currentUser } from "../../Middleware/authentication.middleware";
import { idParamSchema } from "../../utils/common_validation-schema";

export class BrandAdminController {
    listBrands=async(req:Request,res:Response,next:NextFunction):Promise<void> =>{
        const query=listBrandsQuerySchema.parse(req.query)
        const result=await brandService.listBrandsForAdmin(query)
        res.json({data:result.items , mata:result.meta})
    }

    approve =async(req:Request,res:Response,next:NextFunction):Promise<void> =>{
        const user=currentUser(req)
        const param=idParamSchema.parse(req.params)
        const brand = await brandService.approveBrand(param.id,user.id);
        res.json({ data: brand, message: 'Brand approved. The owner can publish now.'});
    }
}


export const brandAdminController =new BrandAdminController()