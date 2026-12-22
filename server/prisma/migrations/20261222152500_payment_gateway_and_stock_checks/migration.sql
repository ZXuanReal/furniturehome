-- AlterTable: payments (add VNPay & MoMo QR reconciliation fields)
ALTER TABLE "payments"
  ADD COLUMN "provider" VARCHAR(30) NOT NULL DEFAULT 'COD',
  ADD COLUMN "vnp_txn_ref" VARCHAR(100),
  ADD COLUMN "vnp_transaction_no" VARCHAR(100),
  ADD COLUMN "vnp_response_code" VARCHAR(20),
  ADD COLUMN "vnp_bank_code" VARCHAR(50),
  ADD COLUMN "transfer_note" VARCHAR(150),
  ADD COLUMN "raw_payload" JSONB,
  ADD COLUMN "confirmed_by" BIGINT;

-- UniqueIndex: payments.vnp_txn_ref
CREATE UNIQUE INDEX "payments_vnp_txn_ref_key" ON "payments"("vnp_txn_ref");

-- AddForeignKey: payments.confirmed_by -> users.id
ALTER TABLE "payments"
  ADD CONSTRAINT "payments_confirmed_by_fkey"
  FOREIGN KEY ("confirmed_by") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Defense-in-depth CHECK constraints against overselling & coupon overuse
ALTER TABLE "product_variants"
  ADD CONSTRAINT "chk_product_variants_stock_non_negative"
  CHECK ("stock_quantity" >= 0);

ALTER TABLE "coupons"
  ADD CONSTRAINT "chk_coupons_used_count_within_limit"
  CHECK ("usage_limit" IS NULL OR "used_count" <= "usage_limit");
