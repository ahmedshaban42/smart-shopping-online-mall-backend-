import { Brand , Prisma} from "@prisma/client";
import { CreateBrandInput, OwnBrandsQuery, UpdateBrandInput,ListBrandsQuery, PublicBrandsQuery } from "./brand.schema";
import { ERROR_CODES } from "../../constants/constants";
import { AppError } from "../../utils/app-error.utils";
import { uniqueSlug } from "../../utils/slug.utils";
import { prisma } from '../../DB/conection';
import { BrandStatus } from "@prisma/client";
import { PageMeta, paginationArgs, paginationMeta } from '../../utils/pagination.utils';
import { isSubscriptionActive , daysLeft } from '../../config/subscription';
import { removeStoredUpload } from "../../Middleware/upload.middleware";


const OWN_BRAND_LIST_SELECT = {
    id: true,
    name: true,
    slug: true,
    logo: true,
    city: true,
    status: true,
    rejectionReason: true,
    subscriptionStartedAt: true,
    subscriptionEndsAt: true,
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.BrandSelect


const ADMIN_BRAND_SELECT={
    ...OWN_BRAND_LIST_SELECT,
    description: true,
    contactPhone: true,
    contactEmail: true,
    address: true,
    proofImageUrl: true,
    proofFacebookUrl: true,
    reviewedById: true,
    reviewedAt: true,
    facebookUrl: true,
    instagramUrl: true,
    owner:{select:{id:true, name:true, email:true}}
}satisfies Prisma.BrandSelect


const PUBLIC_BRAND_CARD_SELECT={
    id:true,
    name:true,
    logo:true,
    slug:true,
    description:true,
    city:true,
    subscriptionEndsAt:true
}satisfies Prisma.BrandSelect


export type SubscriptionView = {
    endsAt: Date | null;
    isActive: boolean;
    daysLeft: number;
    message: string;
};

export type OwnBrandRow=Prisma.BrandGetPayload<{select:typeof OWN_BRAND_LIST_SELECT}> & {subscription:SubscriptionView}
export type AdminBrand=Prisma.BrandGetPayload<{select:typeof ADMIN_BRAND_SELECT}>
export type PublicBrandCard=Prisma.BrandGetPayload<{select:typeof PUBLIC_BRAND_CARD_SELECT}>&{acceptingOrders:boolean}


class BrandService{
    async createOwnBrand(ownerId:string,input:CreateBrandInput,proofImageUrl?:string):Promise<Brand>{
        if(!input.proofFacebookUrl && !proofImageUrl){
            throw AppError.unprocessable(
                ERROR_CODES.PROOF_REQUIRED,
                'Send a photo of the shop or a link to the Facebook page you sell from',
            );
        }
        const slug=await uniqueSlug(input.name,async(candidate)=>{
                const count = await prisma.brand.count({ where: { slug: candidate } });
                return count > 0;
            })

            return prisma.brand.create({
                data: {
                ownerId,
                name: input.name,
                slug,
                logo: input.logo,
                description: input.description,
                contactPhone: input.contactPhone,
                contactEmail: input.contactEmail ?? null,
                facebookUrl: input.facebookUrl ?? null,
                instagramUrl: input.instagramUrl ?? null,
                address: input.address,
                city: input.city,
                proofImageUrl: proofImageUrl ?? null,
                proofFacebookUrl: input.proofFacebookUrl ?? null,
                status: BrandStatus.PENDING,
            },
            })
    }


    async listOwnBrands(ownerId:string,Query:OwnBrandsQuery){
        const where={
            ownerId,
            ...(Query.status?{status:Query.status}:{})
        }

        const [total,brands]=await prisma.$transaction([
            prisma.brand.count({where}),
            prisma.brand.findMany({
                where,
                orderBy: { createdAt: 'asc' },
                ...paginationArgs(Query),
                select:OWN_BRAND_LIST_SELECT
            })
        ])
        const items:OwnBrandRow[]=brands.map((brand) => ({
            ...brand,
            subscription: this.subscriptionView(brand),
            }))
        return {
            items,
            meta:paginationMeta(total,Query)
        }
    }
    

    private subscriptionView(brand: {
        status: BrandStatus;
        subscriptionEndsAt: Date | null;
    }): SubscriptionView {
        const endsAt = brand.subscriptionEndsAt;
        const active = isSubscriptionActive(endsAt);
        const remaining = daysLeft(endsAt);

        let message: string;

        if (brand.status !== BrandStatus.APPROVED) {
            message = `Your brand is ${brand.status}. The subscription starts after the admin approves it.`;
        } else if (active) {
            message = `Your brand can take orders for ${remaining} more day(s).`;
        } else if (endsAt === null) {
            message = 'Your brand is approved but its subscription has not been activated yet.';
        } else {
            message = 'Your subscription has ended. Your brand is still visible, but customers cannot order.';
        }
        return { endsAt, isActive: active, daysLeft: remaining, message };
    }


    async getmyBrand(ownerId:string,brandId:string){
        const brand=await prisma.brand.findFirst({where:{ownerId,id:brandId}})
        if (!brand) throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND, 'Brand not found');
        return{...brand,subscription:this.subscriptionView(brand)}
    }


    async updateOwnBrand(ownerId:string,brandId:string,input:UpdateBrandInput,proofImageUrl?:string):Promise<Brand>{

        const brand=await prisma.brand.findFirst({where:{id:brandId,ownerId}})
        if(!brand){
            throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND,'brand not found')
        }
        if(input.proofFacebookUrl === null && !proofImageUrl && !brand.proofImageUrl){
            throw AppError.unprocessable(ERROR_CODES.PROOF_REQUIRED,'Keep one proof: a photo of the shop or a Facebook page link');
        }

        const renaming=input.name !== undefined && input.name !==brand.name

        if(input.resubmit && brand.status !== BrandStatus.REJECTED){
            throw AppError.conflict(ERROR_CODES.BRAND_NOT_REJECTED,`Only a rejected brand can be sent back for review. This one is ${brand.status}.`);
        }
        const slug = renaming
            ? await uniqueSlug(input.name as string, async (candidate) => {
                const count = await prisma.brand.count({
                    where: { slug: candidate, id: { not: brand.id } },
                });
                return count > 0;
            })
            : undefined;

        const status=
            input.resubmit || (renaming && brand.status === BrandStatus.APPROVED)
                ?BrandStatus.PENDING
                :undefined

        const updated=await prisma.brand.update({
            where:{id:brand.id},
            data:{
                name: input.name,
                slug,
                logo: input.logo,
                description: input.description,
                contactPhone: input.contactPhone,
                contactEmail: input.contactEmail,
                facebookUrl: input.facebookUrl,
                instagramUrl: input.instagramUrl,
                address: input.address,
                city: input.city,
                proofFacebookUrl: input.proofFacebookUrl,
                proofImageUrl,
                status,
                rejectionReason: status === BrandStatus.PENDING ? null : undefined,
                reviewedById: status === BrandStatus.PENDING ? null : undefined,
                reviewedAt: status === BrandStatus.PENDING ? null : undefined,
            }
        })     

        if(proofImageUrl && brand.proofImageUrl && brand.proofImageUrl !== proofImageUrl){
            try{
                await removeStoredUpload(brand.proofImageUrl)
            }catch(deleteError){
                console.error('[proof cleanup]',deleteError)
            }
        }

        return updated




    }

    async listBrandsForAdmin(query:ListBrandsQuery):Promise<{items:AdminBrand[],meta:PageMeta}>{
        const where:Prisma.BrandWhereInput={}
        if(query.status)where.status=query.status
        if(query.q)where.name = { contains: query.q, mode: 'insensitive' };

        const [items,total]=await prisma.$transaction([
            prisma.brand.findMany({
                where,
                orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
                select:ADMIN_BRAND_SELECT,
                ...paginationArgs(query)
            }),
            prisma.brand.count({where})
        ])
        return {items,meta:paginationMeta(total,query)}
    }

    async approveBrand(brandId:string,adminId:string):Promise<Brand>{
        const brand=await prisma.brand.findUnique({where:{id:brandId}})
        if(!brand){
            throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND,'brand not found')
        }
        if(brand.status===BrandStatus.APPROVED){
            throw AppError.conflict(ERROR_CODES.ALREADY_APPROVED,'brand is already approved')
        }
        return await prisma.brand.update({
            where:{id:brandId},
            data:{
                status:BrandStatus.APPROVED,
                reviewedById:adminId,
                reviewedAt:new Date(),
                rejectionReason:null
            }
        })
    }



    async rejectBrand(brandId:string,adminId:string,reason:string):Promise<Brand>{
        const brand=await prisma.brand.findUnique({where:{id:brandId}})
        if(!brand){
            throw AppError.notFound(ERROR_CODES.BRAND_NOT_FOUND,'brand not found')
        }
        if(brand.status===BrandStatus.REJECTED){
            throw AppError.conflict(ERROR_CODES.ALREADY_REJECTED,'brand is already rejected')
        }

        return prisma.brand.update({
            where:{id:brandId},
            data:{
                status:BrandStatus.REJECTED,
                rejectionReason: reason,
                reviewedById: adminId,
                reviewedAt: new Date()
            }
        })

    }

    async listApprovedBrands(query:PublicBrandsQuery):Promise<{items:PublicBrandCard[],meta:PageMeta}>{
        const where:Prisma.BrandWhereInput={status:BrandStatus.APPROVED}
        if(query.q){
            where.name={ contains: query.q, mode: 'insensitive' };
        }
        const [items,total]=await prisma.$transaction([
            prisma.brand.findMany({
                where,
                orderBy: { name: 'asc' },
                select:PUBLIC_BRAND_CARD_SELECT,
                ...paginationArgs(query)
            }),
            prisma.brand.count({where})
        ])
        return{
            items: items.map((brand) => ({
                ...brand,
                acceptingOrders: isSubscriptionActive(brand.subscriptionEndsAt),
            })),
            meta: paginationMeta(total, query),
        };
    }







}

export const brandService=new BrandService()