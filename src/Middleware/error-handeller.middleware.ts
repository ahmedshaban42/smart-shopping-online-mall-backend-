import { Prisma } from '@prisma/client';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/app-error.utils';

type ErrorBody = {
    error: {
        code: string;
        message: string;
        details?: unknown;
    };
};

type Route = (req: Request, res: Response, next: NextFunction) => unknown;

export const errorHandler = (api: Route): RequestHandler => {
    return async (req, res, next) => {
        try {
            await api(req, res, next);
        } catch (error) {
            next(error);
        }
    };
};

export function notFoundHandler(req: Request, res: Response): void {
    const body: ErrorBody = {
        error: { code: 'ROUTE_NOT_FOUND', message: `No route for ${req.method} ${req.originalUrl}` },
    };
    res.status(404).json(body);
}

export const globalErrorHandler = (
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void => {
    if (err instanceof AppError) {
        const body: ErrorBody = { error: { code: err.code, message: err.message, details: err.details } };
        res.status(err.status).json(body);
        return;
    }

    if (err instanceof ZodError) {
        const body: ErrorBody = {
            error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: err.flatten().fieldErrors },
        };
        res.status(422).json(body);
        return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
        const body: ErrorBody = {
            error: { code: 'INVALID_JSON', message: 'Invalid JSON body' },
        };
        res.status(400).json(body);
        return;
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
            const body: ErrorBody = {
                error: { code: 'DUPLICATE_VALUE', message: 'This value already exists', details: err.meta?.target },
            };
            res.status(409).json(body);
            return;
        }
        if (err.code === 'P2025') {
            const body: ErrorBody = { error: { code: 'NOT_FOUND', message: 'Resource not found' } };
            res.status(404).json(body);
            return;
        }
        if (err.code === 'P2003') {
            const body: ErrorBody = {
                error: { code: 'STILL_IN_USE', message: 'This record is still used by other data' },
            };
            res.status(409).json(body);
            return;
        }
    }

    console.error('[error]', err);
    const message = err instanceof Error ? err.message : String(err);
    const body: ErrorBody = {
        error: {
            code: 'INTERNAL_ERROR',
            message: env.NODE_ENV === 'production' ? 'Something went wrong' : message,
        },
    };
    res.status(500).json(body);
};