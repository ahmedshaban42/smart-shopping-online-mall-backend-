import type { Role } from '@prisma/client';

export type AccessTokenPayload = {
  sub: string;
  role: Role;
  email: string;
  tv:number
};

export type AuthUser = {
  id: string;
  role: Role;
  email: string;
};