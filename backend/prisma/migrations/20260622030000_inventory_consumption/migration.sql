ALTER TYPE "InventoryMovementType" ADD VALUE IF NOT EXISTS 'CONSUMPTION';

ALTER TABLE "inventory_movements"
  ADD COLUMN "order_id" UUID;

CREATE INDEX "inventory_movements_order_id_idx" ON "inventory_movements"("order_id");

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;
