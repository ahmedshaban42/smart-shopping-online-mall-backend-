import { Router } from "express";
import { brandController } from "./brand.controller";

const brandRouter=Router()

brandRouter.get(
    '/get-brands',
    brandController.listBrands
)






export default brandRouter