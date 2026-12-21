-- AlterTable
ALTER TABLE "member_mission_displays" ADD COLUMN     "demo_current" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "target_count" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "unit_label" TEXT NOT NULL DEFAULT 'ชิ้น';

-- CreateTable
CREATE TABLE "member_reward_displays" (
    "id" UUID NOT NULL,
    "pos_item_code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "tag" TEXT,
    "image_url" TEXT NOT NULL,
    "points_cost" INTEGER NOT NULL DEFAULT 100,
    "stock_qty" INTEGER,
    "redeemed_count" INTEGER NOT NULL DEFAULT 0,
    "branch_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "start_at" TIMESTAMP(3),
    "end_at" TIMESTAMP(3),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "member_reward_displays_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "member_reward_displays_pos_item_code_key" ON "member_reward_displays"("pos_item_code");

-- CreateIndex
CREATE INDEX "member_reward_displays_is_active_sort_order_idx" ON "member_reward_displays"("is_active", "sort_order");

