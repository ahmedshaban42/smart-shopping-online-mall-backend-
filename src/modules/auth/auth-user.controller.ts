import {Request,Response, NextFunction } from "express";
import{registerSchema , resendCodeSchema , verifyEmailSchema , loginSchema , refreshSchema}from'./auth.schema'
import {authenticationUserService }from './auth-user.service'
import { currentUser } from "../../Middleware/authentication.middleware";





export class AuthUserController{
    register=async(req:Request,res:Response):Promise<void>=>{
        const input=registerSchema.parse(req.body)
        const result=await authenticationUserService.register(input)
        res.status(201).json({data:result,message:'Registered. Check your email for the code.'})
    }


    resendCode=async(req:Request,res:Response):Promise<void>=>{
        const input=resendCodeSchema.parse(req.body)
        await authenticationUserService.resendCode(input.email)
        res.json({ data: { sent: true } });
    }

    verifyEmail=async(req:Request,res:Response):Promise<void>=>{
        const input=verifyEmailSchema.parse(req.body)
        await authenticationUserService.verifyEmail(input)
        res.json({ data: { verified: true } });
    }

    login=async(req:Request,res:Response):Promise<void>=>{
        const input=loginSchema.parse(req.body)
        const session=await authenticationUserService.login(input)
        res.json({data:session})
    }

    refreshSession=async(req:Request,res:Response):Promise<void>=>{
        const input=refreshSchema.parse(req.body)
        const tokens=await authenticationUserService.refreshSession(input.refreshToken)
        res.json({data:tokens})
    }

    logout=async(req:Request,res:Response):Promise<void>=>{
        const input=refreshSchema.parse(req.body)
        await authenticationUserService.logout(input.refreshToken)
        res.status(204).send()
    }

    me=async(req:Request,res:Response):Promise<void>=>{
        const user=currentUser(req)
        const profile=await authenticationUserService.getme(user.id)
        res.json({data:profile})
    }
}

export const authUserController=new AuthUserController()