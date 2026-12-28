import { Request,Response } from "express"
import { currentUser } from "../../Middleware/authentication.middleware"
import { createBrandSchema } from "./brand.schema"
import { brandService } from "./brand.service"
import { removeUpload, uploadedFileUrl } from "../../Middleware/upload.middleware"





export class BrandOwnerController{
    create = async (req: Request, res: Response): Promise<void> =>{
        const user=currentUser(req)
        const input=createBrandSchema.parse(req.body)
        const brand=await brandService.createOwnBrand(user.id,input,uploadedFileUrl(req.file))
        
        res.status(201).json({
            data:brand,
            message: 'Brand created. It stays pending until the admin approves it.'
        })
    }
}

export const brandOwnerController=new BrandOwnerController()