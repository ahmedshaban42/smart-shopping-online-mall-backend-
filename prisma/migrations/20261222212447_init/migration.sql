-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'BRAND_OWNER', 'CUSTOMER');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
