import { Router } from "express";
import { validationMW } from "../../Middleware/validation.middleware";
import { authenticationMiddleware,authorizationMiddleware } from "../../Middleware/authentication.middleware";
import { loginSchema, refreshSchema, registerSchema, resendCodeSchema, verifyEmailSchema } from './auth.schema';
import { authUserController, AuthUserController } from "./auth-user.controller";
const authRouter=Router()


authRouter.post('/register',
    validationMW(registerSchema),
    authUserController.register
)

authRouter.post('/verify-email',
    validationMW(verifyEmailSchema),
    authUserController.verifyEmail
)


authRouter.post('/resend-code',
    validationMW(resendCodeSchema),
    authUserController.resendCode
);

authRouter.post('/login',
    validationMW(loginSchema),
    authUserController.login
);

authRouter.post('/refresh',
    validationMW(refreshSchema),
    authUserController.refreshSession
);

authRouter.post('/logout',
    validationMW(refreshSchema),
    authUserController.logout
);

authRouter.get('/me',
    authenticationMiddleware(),
    authUserController.me
);














export default authRouter