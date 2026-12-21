-- CreateEnum
CREATE TYPE "RetailBlockSection" AS ENUM ('TICKER', 'WEEKLY_CAMPAIGN', 'DAILY_DEALS', 'HOT_DROP', 'MEMBER_CLUB', 'ACTIVITY_SLIDE');

-- CreateEnum
CREATE TYPE "CmsNewsCategory" AS ENUM ('ANNOUNCEMENT', 'ACTIVITY', 'COMMUNITY');

-- CreateTable
CREATE TABLE "cms_retail_blocks" (
    "id" UUID NOT NULL,
    "section" "RetailBlockSection" NOT NULL,
    "placement" TEXT NOT NULL DEFAULT 'DEFAULT',
    "badge" TEXT,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "image_url" TEXT,
    "link_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "start_at" TIMESTAMP(3),
    "end_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cms_retail_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cms_news" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "content" TEXT,
    "category" "CmsNewsCategory" NOT NULL DEFAULT 'ANNOUNCEMENT',
    "image_url" TEXT NOT NULL,
    "read_time_label" TEXT DEFAULT 'อ่าน 2 นาที',
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cms_news_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cms_retail_blocks_section_placement_is_active_sort_order_idx" ON "cms_retail_blocks"("section", "placement", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "cms_news_slug_key" ON "cms_news"("slug");

-- CreateIndex
CREATE INDEX "cms_news_category_is_active_is_featured_published_at_idx" ON "cms_news"("category", "is_active", "is_featured", "published_at");

