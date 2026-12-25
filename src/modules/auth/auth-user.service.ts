import { CODE_TTL_MINUTES, DUMMY_HASH, ERROR_CODES ,MAX_CODE_ATTEMPTS} from '../../constants/constants';
import { prisma } from '../../DB/conection';
import { AppError } from '../../utils/app-error.utils';
import { hashPassword, verifyPassword } from '../../utils/password.utils';
import { LoginInput, RegisterInput, VerifyEmailInput, refreshSchema } from './auth.schema';
import { Role, User } from "@prisma/client"
import {createEmailCode, generateRefreshToken, hashToken, signAccessToken}from '../../utils/token.utils'
import { sendMail } from '../../Services/sent-email.service';






export type PublicUser={
    id:string,
    name:string,
    email:string,
    role:Role,
    emailVerified:boolean
}
export type Session = {
    accessToken: string;
    refreshToken: string;
    user: PublicUser;
};

class AuthenticationUserService{

    toPublicUser(user:User):PublicUser{
        return {
            id:user.id,
            name:user.name,
            email:user.email,
            role:user.role,
            emailVerified:user.emailVerifiedAt!==null,
        }
    }

    async register(input: RegisterInput): Promise<{ userId: string; email: string; role: Role }> {

        const existing = await prisma.user.findUnique({ where: { email: input.email } })
        if (existing && existing.emailVerifiedAt !== null) {
            throw AppError.conflict(ERROR_CODES.EMAIL_TAKEN, 'this email is already registered')
        }

        const passwordHash = await hashPassword(input.password)
        const role = input.accountType === 'BRAND_OWNER' ? Role.BRAND_OWNER : Role.CUSTOMER

        const user = await prisma.user.upsert({
            where: { email: input.email },
            update: { name: input.name, role },
            create: { name: input.name, email: input.email, passwordHash, role },
        })

        await this.issueEmailCode(user.id, user.email)

        return { userId: user.id, email: user.email, role: user.role }
    }

    private async issueEmailCode(userId:string,email:string):Promise<void>{
        const {code,hash}=createEmailCode()
        const expiresAt=new Date(Date.now() + CODE_TTL_MINUTES * 60_000)

        await prisma.$transaction([
            prisma.emailCode.updateMany({
                where:{userId,consumedAt:null},
                data:{consumedAt:new Date()}
            }),
            prisma.emailCode.create({ data: { userId, codeHash: hash, expiresAt }})
        ])

        await sendMail({
            to:email,
            subject:'Your verification code',
            text:`Your code is ${code}. It expires in ${CODE_TTL_MINUTES} minutes.`
        })
    }

    async resendCode(email:string):Promise<void>{
        const user=await prisma.user.findUnique({where:{email}})
        if(!user) {
            throw AppError.notFound(ERROR_CODES.USER_NOT_FOUND,'user not found')
        }
        if(user.emailVerifiedAt){
            throw AppError.conflict(ERROR_CODES.ALREADY_VERIFIED,'This email is already verified')
        }
        await this.issueEmailCode(user.id,email)
    }


    async verifyEmail(input:VerifyEmailInput):Promise<{ verified: true }>{
        const user=await prisma.user.findUnique({where:{email:input.email}})
        if(!user){
            throw AppError.badRequest(ERROR_CODES.INVALID_CODE,'The code is invalid or expired')
        }
        if(user.emailVerifiedAt){
            throw AppError.conflict(ERROR_CODES.ALREADY_VERIFIED,'This email is already verified')
        }

        const record=await prisma.emailCode.findFirst({
            where:{userId:user.id,consumedAt:null},
            orderBy:{createdAt:"desc"}
        })
        if(!record){
            throw AppError.badRequest(ERROR_CODES.INVALID_CODE,'The code is invalid or expired')
        }
        if(record.expiresAt.getTime() < Date.now()){
            throw AppError.badRequest(ERROR_CODES.CODE_EXPIRED,'The code has expired, ask for a new one')
        }
        if(record.attempts >= MAX_CODE_ATTEMPTS){
            throw AppError.badRequest(ERROR_CODES.TOO_MANY_ATTEMPTS,'Too many wrong attempts, ask for a new code')
        }

        if(hashToken(input.code)!==record.codeHash){
            await prisma.emailCode.update({
                where:{id:record.id},
                data:{attempts:{increment:1}}
            })
            throw AppError.badRequest(ERROR_CODES.INVALID_CODE,'The code is invalid or expired')
        }

        await prisma.$transaction([
            prisma.emailCode.update({where:{id:record.id},data:{consumedAt:new Date()}}),
            prisma.user.update({where:{id:user.id},data:{emailVerifiedAt:new Date()}})

        ])
        return {verified:true}
    }


    async login(input:LoginInput):Promise<Session>{
        const user=await prisma.user.findUnique({where:{email:input.email}})
        const passwordOk=await verifyPassword(input.password,user?.passwordHash ?? DUMMY_HASH)
        if(!user || !passwordOk){
            throw AppError.unauthorized(ERROR_CODES.INVALID_CREDENTIALS,'Email or password is incorrect')
        }
        if(!user.emailVerifiedAt){
            throw AppError.forbidden(ERROR_CODES.EMAIL_NOT_VERIFIED,'Verify your email before signing in')
        }
        return this.issueSession(user)
    }

    private async issueSession(user:User):Promise<Session>{
        const accessToken=signAccessToken({
            sub:user.id ,
            role:user.role,
            email:user.email,
            tv:user.tokenVersion
        })
        const refresh=generateRefreshToken()
        await prisma.refreshToken.create({
            data:{
                userId:user.id,
                tokenHash:refresh.tokenHash,
                expiresAt:refresh.expiresAt
            }
        })
        return {accessToken , refreshToken:refresh.token , user:this.toPublicUser(user)}
    }


    async refreshSession(rawtoken:string):Promise<Omit<Session,"user">>{
        const stored=await prisma.refreshToken.findUnique({
            where:{tokenHash:hashToken(rawtoken)},
            include:{user:true}
        })
        if(!stored){
            throw AppError.unauthorized(ERROR_CODES.INVALID_REFRESH_TOKEN,'Refresh token is invalid')
        }

        if(stored.revokedAt){
            await prisma.refreshToken.updateMany({
                where:{userId:stored.userId,revokedAt:null},
                data:{revokedAt:new Date()}
            })

            throw AppError.unauthorized(
                ERROR_CODES.REFRESH_TOKEN_REUSED,
                "Refresh token was reused, all sessions were revoked"
            )
        }
        if(stored.expiresAt.getTime() < Date.now()){
            throw AppError.unauthorized(
                ERROR_CODES.REFRESH_TOKEN_EXPIRED,
                "Refresh token has expired"
            )
        }
        const next=generateRefreshToken()
        const rotated=await prisma.$transaction(async(tx)=>{
            const claimed=await tx.refreshToken.updateMany({
                where:{
                    id:stored.id,
                    revokedAt:null,
                    expiresAt:{
                        gt:new Date()
                    }
                },
                data:{revokedAt:new Date(),replacedByHash:next.tokenHash}
            })
            if(claimed.count!==1)return false

            await tx.refreshToken.create({
                data:{
                    userId:stored.user.id,
                    tokenHash:next.tokenHash,
                    expiresAt:next.expiresAt
                }
            })
            return true
        })
        if (!rotated) {
            const current = await prisma.refreshToken.findUnique({
                where: {
                    id: stored.id,
                },
        });

        if (!current) {
            throw AppError.unauthorized(
            ERROR_CODES.INVALID_REFRESH_TOKEN,
            "Refresh token is invalid"
            );
        }

        if (current.expiresAt <= new Date()) {
            throw AppError.unauthorized(
                ERROR_CODES.REFRESH_TOKEN_EXPIRED,
                "Refresh token has expired"
            );
        }

        if (current.revokedAt) {
            throw AppError.unauthorized(
                ERROR_CODES.REFRESH_TOKEN_REUSED,
                "Refresh token has already been used"
            );
        }

        throw AppError.unauthorized(
        ERROR_CODES.INVALID_REFRESH_TOKEN,
        "Refresh token could not be rotated"
        );
    }
        const accessToken=signAccessToken({
            sub:stored.user.id,
            role:stored.user.role,
            email:stored.user.email,
            tv:stored.user.tokenVersion
        })


        return {accessToken,refreshToken:next.token,}


    }

    async logout(rawtoken:string):Promise<void>{
        await prisma.refreshToken.updateMany({
            where:{
                tokenHash:hashToken(rawtoken),
                revokedAt:null
            },
            data:{revokedAt:new Date()}
        })
    }



    async getme(userId:string):Promise<PublicUser>{
        const user=await prisma.user.findUnique({where:{id:userId}})
        if(!user){
            throw AppError.notFound(ERROR_CODES.USER_NOT_FOUND,'user not found')
        }
        return this.toPublicUser(user)
    }


}

export const authenticationUserService=new AuthenticationUserService()