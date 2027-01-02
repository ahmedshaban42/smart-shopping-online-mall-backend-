
import {Request,Response, NextFunction } from "express";
import { listBrandsQuerySchema ,rejectBrandSchema} from "./brand.schema";
import { brandService } from "./brand.service";
import { currentUser } from "../../Middleware/authentication.middleware";
import { idParamSchema } from "../../utils/common_validation-schema";

export class BrandAdminController {
    listBrands=async(req:Request,res:Response,next:NextFunction):Promise<void> =>{
        const query=listBrandsQuerySchema.parse(req.query)
        const result=await brandService.listBrandsForAdmin(query)
        res.json({data:result.items , meta:result.meta})
    }

    approve =async(req:Request,res:Response,next:NextFunction):Promise<void> =>{
        const user=currentUser(req)
        const param=idParamSchema.parse(req.params)
        const brand = await brandService.approveBrand(param.id,user.id);
        
        res.json({ data: brand, message: 'Brand approved. The brand page is live; products and orders open once the subscription is activated'})
    }



    reject =async(req:Request,res:Response,next:NextFunction):Promise<void>=>{
        const user=currentUser(req)
        const input = rejectBrandSchema.parse(req.body);
        const brand=await brandService.rejectBrand(
            idParamSchema.parse(req.params).id,
            user.id,
            input.reason,
        )
        res.json({ data: brand, message: 'Brand rejected. The owner can fix it and send it back.' });
    }


}


export const brandAdminController =new BrandAdminController()