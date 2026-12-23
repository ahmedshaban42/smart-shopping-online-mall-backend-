import type { Role } from '@prisma/client';

export type AccessTokenPayload = {
  sub: string;
  role: Role;
  email: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}