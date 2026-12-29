import { Request , Response , NextFunction , RequestHandler } from "express";
import { prisma } from "../DB/conection";
import { AppError } from "../utils/app-error.utils";
import { ERROR_CODES } from "../constants/constants";




export const ownedBrandMiddleware=():RequestHandler =>{
    return async(req:Request,_res:Response,next:NextFunction):Promise<void>=>{
        try{
            const userId=req.user?.id
            const brandId=req.brand?.id
            const brand=await prisma.brand.findFirst({
                where:{ownerId:userId,id:brandId},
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