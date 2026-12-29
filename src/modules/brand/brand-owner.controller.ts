import { User } from '@prisma/client';
import { Request,Response } from "express"
import { currentUser } from "../../Middleware/authentication.middleware"
import {createBrandSchema , ownBrandsQuerySchema} from "./brand.schema"
import { brandService } from "./brand.service"
import {uploadedFileUrl } from "../../Middleware/upload.middleware"
import { AppError } from '../../utils/app-error.utils';
import { ERROR_CODES } from '../../constants/constants';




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


    listBrands=async(req: Request, res: Response): Promise<void> =>{
        const user=currentUser(req)
        const Query=ownBrandsQuerySchema.parse(req.query)
        const {items , meta}=await brandService.listOwnBrands(user.id,Query)
        res.json({date:items,meta})
    }





    getMybrand = async (req: Request, res: Response): Promise<void> => {
    const user = currentUser(req);
    const brandId = req.brand?.id;
    if (!brandId) {
        throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND,'Brand not found');
    }
    const brand = await brandService.getmyBrand(user.id, brandId);

    res.status(200).json({
        success: true,
        data: {
            brand
        }
    });
};
























}


    

export const brandOwnerController=new BrandOwnerController()