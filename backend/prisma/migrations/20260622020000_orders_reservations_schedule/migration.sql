CREATE TYPE "OrderStatus" AS ENUM (
  'QUOTE',
  'AWAITING_CONFIRMATION',
  'CONFIRMED',
  'AWAITING_PRODUCTION',
  'IN_PRODUCTION',
  'READY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED'
);

CREATE TYPE "PaymentStatus" AS ENUM ('NOT_PAID', 'PARTIAL', 'PAID');
CREATE TYPE "DeliveryDateStatus" AS ENUM ('CALCULATED', 'CONDITIONED_TO_PURCHASE', 'CONFIRMED', 'UNAVAILABLE');
CREATE TYPE "InventoryReservationStatus" AS ENUM ('RESERVED', 'PARTIAL', 'MISSING', 'RELEASED', 'CONSUMED');
CREATE TYPE "ProductionScheduleStatus" AS ENUM ('RESERVED', 'RELEASED', 'COMPLETED', 'CANCELLED');

CREATE TABLE "orders" (
  "id" UUID NOT NULL,
  "number" SERIAL NOT NULL,
  "customer_id" UUID,
  "responsible_user_id" UUID,
  "status" "OrderStatus" NOT NULL DEFAULT 'AWAITING_CONFIRMATION',
  "payment_status" "PaymentStatus" NOT NULL DEFAULT 'NOT_PAID',
  "requested_delivery_at" TIMESTAMP(3),
  "minimum_delivery_at" TIMESTAMP(3),
  "predicted_delivery_at" TIMESTAMP(3),
  "confirmed_delivery_at" TIMESTAMP(3),
  "delivery_date_status" "DeliveryDateStatus" NOT NULL DEFAULT 'CALCULATED',
  "total_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "production_minutes" INTEGER NOT NULL DEFAULT 0,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_items" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "product_id" UUID,
  "recipe_version_id" UUID,
  "product_name" VARCHAR(160) NOT NULL,
  "quantity" DECIMAL(12,3) NOT NULL,
  "unit_price" DECIMAL(12,2) NOT NULL,
  "total_price" DECIMAL(12,2) NOT NULL,
  "custom_description" TEXT,
  "recipe_snapshot" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "order_status_history" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "from_status" "OrderStatus",
  "to_status" "OrderStatus" NOT NULL,
  "changed_by_id" UUID,
  "reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "inventory_reservations" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "ingredient_id" UUID NOT NULL,
  "required_quantity" DECIMAL(14,3) NOT NULL,
  "reserved_quantity" DECIMAL(14,3) NOT NULL,
  "missing_quantity" DECIMAL(14,3) NOT NULL,
  "unit_id" UUID NOT NULL,
  "status" "InventoryReservationStatus" NOT NULL DEFAULT 'RESERVED',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "inventory_reservations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shopping_item_orders" (
  "id" UUID NOT NULL,
  "shopping_list_item_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unit_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "shopping_item_orders_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "production_capacity_days" (
  "id" UUID NOT NULL,
  "day_of_week" INTEGER NOT NULL,
  "available_minutes" INTEGER NOT NULL DEFAULT 480,
  "is_open" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "production_capacity_days_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "production_schedule" (
  "id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "scheduled_date" DATE NOT NULL,
  "start_at" TIMESTAMP(3),
  "end_at" TIMESTAMP(3),
  "reserved_minutes" INTEGER NOT NULL,
  "status" "ProductionScheduleStatus" NOT NULL DEFAULT 'RESERVED',
  "responsible_user_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "production_schedule_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "orders_number_key" ON "orders"("number");
CREATE INDEX "orders_customer_id_idx" ON "orders"("customer_id");
CREATE INDEX "orders_responsible_user_id_idx" ON "orders"("responsible_user_id");
CREATE INDEX "orders_status_idx" ON "orders"("status");
CREATE INDEX "orders_requested_delivery_at_idx" ON "orders"("requested_delivery_at");
CREATE INDEX "orders_minimum_delivery_at_idx" ON "orders"("minimum_delivery_at");
CREATE INDEX "orders_confirmed_delivery_at_idx" ON "orders"("confirmed_delivery_at");

CREATE INDEX "order_items_order_id_idx" ON "order_items"("order_id");
CREATE INDEX "order_items_product_id_idx" ON "order_items"("product_id");
CREATE INDEX "order_items_recipe_version_id_idx" ON "order_items"("recipe_version_id");

CREATE INDEX "order_status_history_order_id_idx" ON "order_status_history"("order_id");
CREATE INDEX "order_status_history_changed_by_id_idx" ON "order_status_history"("changed_by_id");
CREATE INDEX "order_status_history_created_at_idx" ON "order_status_history"("created_at");

CREATE INDEX "inventory_reservations_order_id_idx" ON "inventory_reservations"("order_id");
CREATE INDEX "inventory_reservations_ingredient_id_idx" ON "inventory_reservations"("ingredient_id");
CREATE INDEX "inventory_reservations_unit_id_idx" ON "inventory_reservations"("unit_id");
CREATE INDEX "inventory_reservations_status_idx" ON "inventory_reservations"("status");

CREATE UNIQUE INDEX "shopping_item_orders_shopping_list_item_id_order_id_key"
  ON "shopping_item_orders"("shopping_list_item_id", "order_id");
CREATE INDEX "shopping_item_orders_order_id_idx" ON "shopping_item_orders"("order_id");
CREATE INDEX "shopping_item_orders_unit_id_idx" ON "shopping_item_orders"("unit_id");

CREATE UNIQUE INDEX "production_capacity_days_day_of_week_key" ON "production_capacity_days"("day_of_week");

CREATE INDEX "production_schedule_order_id_idx" ON "production_schedule"("order_id");
CREATE INDEX "production_schedule_scheduled_date_idx" ON "production_schedule"("scheduled_date");
CREATE INDEX "production_schedule_status_idx" ON "production_schedule"("status");
CREATE INDEX "production_schedule_responsible_user_id_idx" ON "production_schedule"("responsible_user_id");

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_customer_id_fkey"
  FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_responsible_user_id_fkey"
  FOREIGN KEY ("responsible_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_recipe_version_id_fkey"
  FOREIGN KEY ("recipe_version_id") REFERENCES "recipe_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "order_status_history"
  ADD CONSTRAINT "order_status_history_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "order_status_history"
  ADD CONSTRAINT "order_status_history_changed_by_id_fkey"
  FOREIGN KEY ("changed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "inventory_reservations"
  ADD CONSTRAINT "inventory_reservations_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "inventory_reservations"
  ADD CONSTRAINT "inventory_reservations_ingredient_id_fkey"
  FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "inventory_reservations"
  ADD CONSTRAINT "inventory_reservations_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_item_orders"
  ADD CONSTRAINT "shopping_item_orders_shopping_list_item_id_fkey"
  FOREIGN KEY ("shopping_list_item_id") REFERENCES "shopping_list_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shopping_item_orders"
  ADD CONSTRAINT "shopping_item_orders_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shopping_item_orders"
  ADD CONSTRAINT "shopping_item_orders_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "production_schedule"
  ADD CONSTRAINT "production_schedule_order_id_fkey"
  FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "production_schedule"
  ADD CONSTRAINT "production_schedule_responsible_user_id_fkey"
  FOREIGN KEY ("responsible_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_total_amount_nonnegative_check" CHECK ("total_amount" >= 0),
  ADD CONSTRAINT "orders_production_minutes_nonnegative_check" CHECK ("production_minutes" >= 0);

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_quantity_positive_check" CHECK ("quantity" > 0),
  ADD CONSTRAINT "order_items_unit_price_nonnegative_check" CHECK ("unit_price" >= 0),
  ADD CONSTRAINT "order_items_total_price_nonnegative_check" CHECK ("total_price" >= 0);

ALTER TABLE "inventory_reservations"
  ADD CONSTRAINT "inventory_reservations_required_quantity_positive_check" CHECK ("required_quantity" > 0),
  ADD CONSTRAINT "inventory_reservations_reserved_quantity_nonnegative_check" CHECK ("reserved_quantity" >= 0),
  ADD CONSTRAINT "inventory_reservations_missing_quantity_nonnegative_check" CHECK ("missing_quantity" >= 0),
  ADD CONSTRAINT "inventory_reservations_reserved_not_above_required_check" CHECK ("reserved_quantity" <= "required_quantity");

ALTER TABLE "shopping_item_orders"
  ADD CONSTRAINT "shopping_item_orders_quantity_positive_check" CHECK ("quantity" > 0);

ALTER TABLE "production_capacity_days"
  ADD CONSTRAINT "production_capacity_days_day_of_week_check" CHECK ("day_of_week" >= 0 AND "day_of_week" <= 6),
  ADD CONSTRAINT "production_capacity_days_available_minutes_nonnegative_check" CHECK ("available_minutes" >= 0);

ALTER TABLE "production_schedule"
  ADD CONSTRAINT "production_schedule_reserved_minutes_positive_check" CHECK ("reserved_minutes" > 0);
