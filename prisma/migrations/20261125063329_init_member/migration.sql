-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');

-- CreateTable
CREATE TABLE "members" (
    "id" UUID NOT NULL,
    "member_code" TEXT,
    "line_user_id" TEXT,
    "phone" TEXT,
    "phone_verified_at" TIMESTAMP(3),
    "name" TEXT NOT NULL,
    "birth_date" DATE,
    "home_branch_code" TEXT,
    "current_points" INTEGER NOT NULL DEFAULT 0,
    "total_spend" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "MemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "members_member_code_key" ON "members"("member_code");

-- CreateIndex
CREATE UNIQUE INDEX "members_line_user_id_key" ON "members"("line_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "members_phone_key" ON "members"("phone");
