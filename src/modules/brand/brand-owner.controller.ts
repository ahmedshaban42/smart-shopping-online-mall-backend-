import { User } from '@prisma/client';
import { Request,Response } from "express"
import { currentUser } from "../../Middleware/authentication.middleware"
import {createBrandSchema , ownBrandsQuerySchema, updateBrandSchema} from "./brand.schema"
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
        res.json({data:items,meta})
    }





    getMybrand = async (req: Request, res: Response): Promise<void> => {
    const user = currentUser(req);
    const brandId = req.brand?.id;
    if (!brandId) {
        throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND,'Brand not found');
    }
    const brand = await brandService.getmyBrand(user.id, brandId);

    res.status(200).json({
        data: {
            brand
        }
    });
    };


    updateBrand=async (req: Request, res: Response): Promise<void> =>{
        const user=currentUser(req)
        const brand=req.brand
        if(!brand){
            throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND,'brand not found')
        }
        const input=updateBrandSchema.parse(req.body)
        if(!req.file && Object.keys(input).length === 0){
            throw AppError.unprocessable(ERROR_CODES.VALIDATION_ERROR,'Send at least one field or a new proof photo')
        }
        const updated=await brandService.updateOwnBrand(
            user.id,
            brand?.id,
            input,
            uploadedFileUrl(req.file)
        )
        
        res.json({ data: updated, message: 'Brand updated.' });
    }






















}


    

export const brandOwnerController=new BrandOwnerController()