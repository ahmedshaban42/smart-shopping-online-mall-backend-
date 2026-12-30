import { Request , Response , NextFunction , RequestHandler } from "express";
import { prisma } from "../DB/conection";
import { AppError } from "../utils/app-error.utils";
import { ERROR_CODES } from "../constants/constants";
import { currentUser } from "./authentication.middleware";
import { uuidSchema } from "../utils/common_validation-schema";



export const ownedBrandMiddleware=():RequestHandler =>{
    return async(req:Request,_res:Response,next:NextFunction):Promise<void>=>{
        try{
            const user=currentUser(req)
            const brandId = req.params.brandId;
            if (typeof brandId !== 'string' || !uuidSchema.safeParse(brandId).success) {
                throw AppError.badRequest(ERROR_CODES.INVALID_BRAND_ID,'The brand id in the path is not a valid id');
            }
            const brand=await prisma.brand.findFirst({
                where:{ownerId:user.id,id:brandId},
                select:{id:true , name:true , slug:true , status:true}
            })
            if(!brand){
                throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND,'can not find brand')
            }
            req.brand=brand
            next()
        }catch(error){
            next(error)
        }
    }
}