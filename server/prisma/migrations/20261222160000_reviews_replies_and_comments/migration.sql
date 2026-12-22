-- AlterTable: reviews (add shop reply, updated_at, rating CHECK constraint, composite index)
ALTER TABLE "reviews"
  ADD COLUMN IF NOT EXISTS "staff_reply" TEXT,
  ADD COLUMN IF NOT EXISTS "replied_by" BIGINT,
  ADD COLUMN IF NOT EXISTS "replied_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reviews_replied_by_fkey'
  ) THEN
    ALTER TABLE "reviews"
      ADD CONSTRAINT "reviews_replied_by_fkey"
      FOREIGN KEY ("replied_by") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_reviews_rating_range'
  ) THEN
    ALTER TABLE "reviews"
      ADD CONSTRAINT "chk_reviews_rating_range"
      CHECK ("rating" >= 1 AND "rating" <= 5);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "reviews_product_id_status_created_at_idx"
  ON "reviews"("product_id", "status", "created_at");

-- CreateTable: product_comments (public Q&A and comments with 1-level replies)
CREATE TABLE IF NOT EXISTS "product_comments" (
  "id" BIGSERIAL NOT NULL,
  "product_id" BIGINT NOT NULL,
  "user_id" BIGINT NOT NULL,
  "parent_id" BIGINT,
  "content" TEXT NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'VISIBLE',
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT "product_comments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_comments_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "products"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "product_comments_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "product_comments_parent_id_fkey"
    FOREIGN KEY ("parent_id") REFERENCES "product_comments"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "product_comments_product_id_status_created_at_idx"
  ON "product_comments"("product_id", "status", "created_at");

CREATE INDEX IF NOT EXISTS "product_comments_parent_id_idx"
  ON "product_comments"("parent_id");
