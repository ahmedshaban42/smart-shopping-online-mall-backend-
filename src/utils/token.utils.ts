import  jwt  from "jsonwebtoken";
import { AccessTokenPayload } from "../types/types";
import { env } from "../config/env";
import type { Role } from "@prisma/client";
import { AppError } from "./app-error.utils";
import {createHash , randomBytes , randomInt }from 'node:crypto'




export function signAccessToken(payload:AccessTokenPayload):string{
    return jwt.sign(payload,env.JWT_ACCESS_SECRET,{
        expiresIn:env.JWT_ACCESS_TTL_MINUTES * 60,
    })
}


export function verifyAccessToken(token:string):AccessTokenPayload{
    try{
        const decoded=jwt.verify(token,env.JWT_ACCESS_SECRET)
        if(typeof decoded==='string' || !decoded.sub){
            throw new Error('malformed token')
        }
        const tv = (decoded as { tv?: number }).tv
        if (typeof tv !== 'number') {
            throw new Error('missing token version')
        }
        return {
            sub:String(decoded.sub),
            role:(decoded as {role:Role}).role,
            email:(decoded as {email:string}).email,
            tv
        }
    }catch {
    throw AppError.unauthorized('INVALID_TOKEN', 'Invalid or expired access token');
    }
}

export function hashToken(token:string):string{
    return createHash('sha256').update(token).digest('hex')
}

export function generateRefreshToken(): {
    token: string;
    tokenHash: string;
    expiresAt: Date;
} {
    const token = randomBytes(48).toString('hex');
    return {
        token,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000),
    };
}

export function createEmailCode(): { code: string; hash: string } {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    return { code, hash: hashToken(code) };
}