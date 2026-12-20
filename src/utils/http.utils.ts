import { Request } from 'express';
import { AppError } from './app-error.utils';
import {ERROR_CODES}from '../constants/constants'
/**
 * Express 5 types a route param as string | string[], because a wildcard route
 * can capture several segments. Normalise it once, here.
 */
export function routeParam(req: Request, name: string): string {
    const value = req.params[name];
    if (typeof value !== 'string' || value.length === 0) {
        throw AppError.badRequest(ERROR_CODES.INVALID_PARAM, `Missing or invalid route parameter: ${name}`);
    }
    return value;
}