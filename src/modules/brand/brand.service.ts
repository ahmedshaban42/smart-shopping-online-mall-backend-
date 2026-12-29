import { ALLOWED_TYPES } from './../../constants/constants';
import { Brand , Prisma} from "@prisma/client";
import { CreateBrandInput, OwnBrandsQuery } from "./brand.schema";
import { ERROR_CODES } from "../../constants/constants";
import { AppError } from "../../utils/app-error.utils";
import { uniqueSlug } from "../../utils/slug.utils";
import { prisma } from '../../DB/conection';
import { BrandStatus } from "@prisma/client";
import { paginationArgs, paginationMeta } from '../../utils/pagination.utils';
import { isSubscriptionActive , daysLeft } from '../../config/subscription';
import id from 'zod/v4/locales/id.js';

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

export type SubscriptionView = {
    endsAt: Date | null;
    isActive: boolean;
    daysLeft: number;
    message: string;
};

export type OwnBrandRow=Prisma.BrandGetPayload<{select:typeof OWN_BRAND_LIST_SELECT}> & {subscription:SubscriptionView}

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


}

export const brandService=new BrandService()