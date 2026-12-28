import { ERROR_CODES } from './../constants/constants';
import { Role } from "@prisma/client";
import { NextFunction,Request,Response,RequestHandler } from "express";
import  {prisma}  from '../DB/conection';
import { AppError } from "../utils/app-error.utils";
import { verifyAccessToken } from "../utils/token.utils";
import { AuthUser } from '../types/types';





export const authenticationMiddleware=():RequestHandler=>{
    return async (req:Request,_res:Response,next:NextFunction):Promise<void>=>{
        const header=req.header("authorization")
        if(!header ||! header.startsWith("Bearer ")){
            next(AppError.unauthorized(ERROR_CODES.MISSING_TOKEN,'Send an "Authorization: Bearer <token>" header'))
            return
        }
        try{
            const paylod=verifyAccessToken(header.slice('Bearer '.length).trim())
            const user=await prisma.user.findUnique({
                where:{id:paylod.sub},
                select:{id:true , email:true , tokenVersion:true , role:true}
            })
            if(!user){
                next(AppError.unauthorized(ERROR_CODES.INVALID_TOKEN,'Invalid or expired access token'))
                return
            }
            if(user.tokenVersion !== paylod.tv){
                next(AppError.unauthorized(ERROR_CODES.TOKEN_REVOKED, 'Session is no longer valid, please sign in again'));
                return;
            }
            req.user={id:user.id,email:user.email,role:user.role}
            next()
        }catch(error){
            next(error)
        }
    }
}

export const authorizationMiddleware=(...roles:Role[]):RequestHandler=>{
    return (req: Request, _res: Response, next: NextFunction): void =>{
        if(!req.user){
            next(AppError.unauthorized(ERROR_CODES.MISSING_TOKEN,'Authentication required'))
            return
        }
        if(!roles.includes(req.user.role)){
            next(AppError.forbidden(ERROR_CODES.FORBIDDEN, 'You do not have access to this resource'));
            return;
        }
        next()
    }
}

export function currentUser(req:Request):AuthUser{
    if(!req.user){
        throw AppError.unauthorized(ERROR_CODES.MISSING_TOKEN, 'Authentication required');
    }
    return req.user
}