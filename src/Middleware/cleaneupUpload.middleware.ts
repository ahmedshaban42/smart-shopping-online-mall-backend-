import { Request , Response , NextFunction} from "express"
import { removeUpload } from "./upload.middleware"



export const cleanupUploadMW =async(error: unknown,req: Request,_res: Response,next: NextFunction):Promise<void> =>{
    if(req.file){
        try{
            await removeUpload(req.file)
        }catch(cleaneupError){
            console.log("[cleaneup]",cleaneupError)
        }
    }

    next(error)
}