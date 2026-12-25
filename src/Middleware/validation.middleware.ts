import { RequestHandler } from 'express';
import { ZodTypeAny } from 'zod';

type Source = 'body' | 'query' | 'params';

// Same idea as MediBook's validationMW: the schema runs before the controller,
// so a bad request never reaches the business logic.
    export const validationMW = (schema: ZodTypeAny, source: Source = 'body'): RequestHandler => {
    return (req, res, next) => {
        const result = schema.safeParse(req[source]);

        if (!result.success) {
        res.status(422).json({
            error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid input',
            details: result.error.flatten().fieldErrors,
            },
        });
        return;
        }

        // req.query is read-only in Express 5, so only the body is replaced here.
        if (source === 'body') req.body = result.data;
        next();
    };
    };