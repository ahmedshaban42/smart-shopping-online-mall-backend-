import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ALLOWED_TYPES, ERROR_CODES  , MAX_FILE_SIZE ,  IMAGE_SIGNATURES} from '../constants/constants';
import { AppError } from '../utils/app-error.utils';

/** Where the proof photos land. Served as /uploads/<file> by main.ts. */
export const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });



const proofUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 20 },
    fileFilter: (_req, file, done) => {
        // Quick pre-check only; the real check runs on the file bytes
        if (!ALLOWED_TYPES.has(file.mimetype)) {
            done(AppError.unprocessable(ERROR_CODES.INVALID_FILE_TYPE, 'Upload a JPG, PNG or WebP photo'));
            return;
        }
        done(null, true);
    },
}).single('proofImage');

async function saveImage(file: Express.Multer.File): Promise<void> {
    const type = IMAGE_SIGNATURES.find((signature) => signature.matches(file.buffer));

    if (!type) {
        throw AppError.unprocessable(ERROR_CODES.INVALID_FILE_TYPE, 'Upload a JPG, PNG or WebP photo');
    }

    file.filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${type.ext}`;
    file.path = path.join(UPLOAD_DIR, file.filename);

    await fs.promises.writeFile(file.path, file.buffer);
}

export const proofUploadMW = (req: Request, res: Response, next: NextFunction): void => {
    proofUpload(req, res, async (error: unknown) => {
        if (error instanceof multer.MulterError) {
            next(
                AppError.unprocessable(
                    ERROR_CODES.UPLOAD_FAILED,
                    error.code === 'LIMIT_FILE_SIZE' ? 'The photo is larger than 5 MB' : error.message,
                ),
            );
            return;
        }

        if (error) {
            next(error);
            return;
        }

        try {
            if (req.file) await saveImage(req.file);
            next();
        } catch (saveError) {
            next(saveError);
        }
    });
};

export function uploadedFileUrl(file: Express.Multer.File | undefined): string | undefined {
    return file ? `/uploads/${file.filename}` : undefined;
}

export async function removeUpload(file: Express.Multer.File | undefined): Promise<void> {
    if (file?.path) await fs.promises.rm(file.path, { force: true });
}