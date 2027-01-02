import { publicBrandsQuerySchema } from "./brand.schema"
import { Request,Response } from "express"
import { brandService } from "./brand.service"




export class BrandController{
    listBrands= async (req:Request,res:Response):Promise<void> =>{
        const query=publicBrandsQuerySchema.parse(req.query)
        const result=await brandService.listApprovedBrands(query)
        res.json({data:result.items,meta:result.meta})
    }
}

export const brandController=new BrandController()