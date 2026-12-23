import { compare,hash } from "bcryptjs";
import { env } from "../config/env";

const salt_roun=env.SALT_ROUNDS

export function hashPassword(plain:string):Promise<string>{
    return hash(plain,salt_roun)
}

export function verifyPassword(plain:string,passwordHash:string):Promise<boolean>{
    return compare(plain,passwordHash)
}