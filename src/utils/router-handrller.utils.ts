import type { Express } from "express";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import {env}from '../config/env'
import { globalErrorHandler,notFoundHandler } from "../Middleware/error-handeller.middleware";
import authRouter from "../modules/auth/auth.routes";
import brandOwnerRouter from "../modules/brand/brand-owner.routes";
import brandAdminRouter from "../modules/brand/brand-admin.routes";
import brandRouter from "../modules/brand/brand.routes";

const authlimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.AUTH_RATE_LIMIT,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator:(req)=>{
        const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : ''
        return email ? `auth|${email}` : `ip|${ipKeyGenerator(req.ip ?? '')}`
    },
    message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts, try again later' } },
});

const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests, try again later' } },
})

const routerhandellar=(app:Express):void=>{
    app.use(limit)

    app.use('/api/v1/auth',authlimit,authRouter)
    app.use('/api/v1/brand-owner',brandOwnerRouter)
    app.use('/api/v1/admin',brandAdminRouter)
    app.use('/api/v1/brands',brandRouter)
    app.use(notFoundHandler)
    app.use(globalErrorHandler)
}

export default routerhandellar