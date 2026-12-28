import { Brand } from "@prisma/client";
import { CreateBrandInput } from "./brand.schema";
import { ERROR_CODES } from "../../constants/constants";
import { AppError } from "../../utils/app-error.utils";
import { uniqueSlug } from "../../utils/slug.utils";
import { prisma } from '../../DB/conection';
import { BrandStatus } from "@prisma/client";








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
}

export const brandService=new BrandService()