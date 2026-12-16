-- CreateEnum
CREATE TYPE "CmsChannel" AS ENUM ('RETAIL', 'MINIAPP', 'BOTH');

-- CreateEnum
CREATE TYPE "CmsBannerSlot" AS ENUM ('HERO', 'PROMO_STRIP', 'POPUP', 'TICKER');

-- CreateEnum
CREATE TYPE "CouponDiscountType" AS ENUM ('FIXED_AMOUNT', 'PERCENT', 'FREE_ITEM');

-- CreateEnum
CREATE TYPE "CouponTriggerType" AS ENUM ('MANUAL_CLAIM', 'BIRTHDAY', 'WELCOME', 'POINT_REDEEM');

-- CreateEnum
CREATE TYPE "MissionDisplayCategory" AS ENUM ('SHOPPING', 'FRESH', 'COFFEE', 'INVITE');

-- CreateTable
CREATE TABLE "cms_banners" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "channel" "CmsChannel" NOT NULL DEFAULT 'BOTH',
    "slot" "CmsBannerSlot" NOT NULL DEFAULT 'HERO',
    "desktop_image_url" TEXT NOT NULL,
    "mobile_image_url" TEXT,
    "link_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "start_at" TIMESTAMP(3),
    "end_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cms_banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cms_promotions" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "description" TEXT,
    "image_url" TEXT NOT NULL,
    "badge" TEXT,
    "channel" "CmsChannel" NOT NULL DEFAULT 'BOTH',
    "branch_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "start_at" TIMESTAMP(3),
    "end_at" TIMESTAMP(3),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cms_promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupons" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "pos_promo_code" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "image_url" TEXT,
    "discount_type" "CouponDiscountType" NOT NULL DEFAULT 'FIXED_AMOUNT',
    "discount_value" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "min_spend" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "points_cost" INTEGER NOT NULL DEFAULT 0,
    "total_quota" INTEGER,
    "claimed_count" INTEGER NOT NULL DEFAULT 0,
    "per_member_limit" INTEGER NOT NULL DEFAULT 1,
    "trigger_type" "CouponTriggerType" NOT NULL DEFAULT 'MANUAL_CLAIM',
    "branch_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "start_at" TIMESTAMP(3),
    "end_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "member_mission_displays" (
    "id" UUID NOT NULL,
    "pos_mission_id" INTEGER NOT NULL,
    "display_title" TEXT NOT NULL,
    "description" TEXT,
    "reward_label" TEXT NOT NULL,
    "category" "MissionDisplayCategory" NOT NULL DEFAULT 'SHOPPING',
    "image_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "member_mission_displays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_logs" (
    "id" UUID NOT NULL,
    "staff_id" TEXT,
    "staff_name" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "before_json" JSONB,
    "after_json" JSONB,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cms_banners_channel_slot_is_active_sort_order_idx" ON "cms_banners"("channel", "slot", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "cms_promotions_slug_key" ON "cms_promotions"("slug");

-- CreateIndex
CREATE INDEX "cms_promotions_channel_is_active_is_featured_sort_order_idx" ON "cms_promotions"("channel", "is_active", "is_featured", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "coupons_code_key" ON "coupons"("code");

-- CreateIndex
CREATE INDEX "coupons_is_active_trigger_type_start_at_end_at_idx" ON "coupons"("is_active", "trigger_type", "start_at", "end_at");

-- CreateIndex
CREATE UNIQUE INDEX "member_mission_displays_pos_mission_id_key" ON "member_mission_displays"("pos_mission_id");

-- CreateIndex
CREATE INDEX "member_mission_displays_is_active_sort_order_idx" ON "member_mission_displays"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "admin_audit_logs_entity_type_entity_id_created_at_idx" ON "admin_audit_logs"("entity_type", "entity_id", "created_at");

