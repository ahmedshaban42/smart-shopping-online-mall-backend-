import { Router } from "express";
import { brandController } from "./brand.controller";

const brandRouter=Router()

brandRouter.get(
    '/get-btands',
    brandController.listBrands
)






export default brandRouter