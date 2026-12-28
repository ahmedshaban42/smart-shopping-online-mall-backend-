import  {BrandStatus, Role } from '@prisma/client';



declare global {
  namespace Express {
    interface Request {
      user?: {
        id:string,
        email:string,
        role:Role
      },
      brand?: {
        id: string;
        name: string;
        slug: string;
        status: BrandStatus;
      }
    }
  }
}
export{} 