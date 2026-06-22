CREATE TYPE "InventoryMovementType" AS ENUM ('ENTRY', 'ADJUSTMENT', 'LOSS', 'PURCHASE');
CREATE TYPE "InventoryBatchStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'DEPLETED');
CREATE TYPE "ShoppingListStatus" AS ENUM ('OPEN', 'PARTIALLY_PURCHASED', 'PURCHASED', 'CANCELLED');
CREATE TYPE "ShoppingListItemStatus" AS ENUM ('PENDING', 'PARTIAL', 'PURCHASED', 'CANCELLED');
CREATE TYPE "ShoppingTripStatus" AS ENUM ('PLANNED', 'COMPLETED', 'CANCELLED');

ALTER TABLE "ingredients"
  ADD COLUMN "preferred_supplier_id" UUID,
  ADD COLUMN "physical_quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  ADD COLUMN "reserved_quantity" DECIMAL(14,3) NOT NULL DEFAULT 0;

CREATE TABLE "suppliers" (
  "id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "phone" VARCHAR(40),
  "email" VARCHAR(255),
  "notes" TEXT,
  "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "inventory_batches" (
  "id" UUID NOT NULL,
  "ingredient_id" UUID NOT NULL,
  "supplier_id" UUID,
  "initial_quantity" DECIMAL(14,3) NOT NULL,
  "current_quantity" DECIMAL(14,3) NOT NULL,
  "unit_id" UUID NOT NULL,
  "expires_at" DATE,
  "lot_number" VARCHAR(80),
  "storage_location" VARCHAR(120),
  "status" "InventoryBatchStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "inventory_batches_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "inventory_movements" (
  "id" UUID NOT NULL,
  "ingredient_id" UUID NOT NULL,
  "batch_id" UUID,
  "type" "InventoryMovementType" NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "converted_quantity" DECIMAL(14,3) NOT NULL,
  "unit_id" UUID NOT NULL,
  "previous_physical_quantity" DECIMAL(14,3) NOT NULL,
  "new_physical_quantity" DECIMAL(14,3) NOT NULL,
  "previous_reserved_quantity" DECIMAL(14,3) NOT NULL,
  "new_reserved_quantity" DECIMAL(14,3) NOT NULL,
  "reason" TEXT,
  "user_id" UUID,
  "shopping_trip_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "inventory_movements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shopping_lists" (
  "id" UUID NOT NULL,
  "status" "ShoppingListStatus" NOT NULL DEFAULT 'OPEN',
  "planned_date" DATE,
  "created_by_id" UUID,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "shopping_lists_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shopping_list_items" (
  "id" UUID NOT NULL,
  "shopping_list_id" UUID NOT NULL,
  "ingredient_id" UUID NOT NULL,
  "supplier_id" UUID,
  "quantity" DECIMAL(14,3) NOT NULL,
  "purchased_quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "unit_id" UUID NOT NULL,
  "status" "ShoppingListItemStatus" NOT NULL DEFAULT 'PENDING',
  "is_manual" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "shopping_list_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shopping_trips" (
  "id" UUID NOT NULL,
  "shopping_list_id" UUID,
  "scheduled_at" TIMESTAMP(3),
  "completed_at" TIMESTAMP(3),
  "status" "ShoppingTripStatus" NOT NULL DEFAULT 'PLANNED',
  "responsible_user_id" UUID,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "shopping_trips_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "shopping_trip_items" (
  "id" UUID NOT NULL,
  "shopping_trip_id" UUID NOT NULL,
  "shopping_list_item_id" UUID,
  "ingredient_id" UUID NOT NULL,
  "supplier_id" UUID,
  "planned_quantity" DECIMAL(14,3) NOT NULL,
  "purchased_quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "unit_id" UUID NOT NULL,
  "unit_price" DECIMAL(12,2),
  "batch_id" UUID,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "shopping_trip_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ingredients_preferred_supplier_id_idx" ON "ingredients"("preferred_supplier_id");

CREATE INDEX "suppliers_name_idx" ON "suppliers"("name");
CREATE INDEX "suppliers_status_idx" ON "suppliers"("status");

CREATE INDEX "inventory_batches_ingredient_id_idx" ON "inventory_batches"("ingredient_id");
CREATE INDEX "inventory_batches_supplier_id_idx" ON "inventory_batches"("supplier_id");
CREATE INDEX "inventory_batches_unit_id_idx" ON "inventory_batches"("unit_id");
CREATE INDEX "inventory_batches_expires_at_idx" ON "inventory_batches"("expires_at");
CREATE INDEX "inventory_batches_status_idx" ON "inventory_batches"("status");

CREATE INDEX "inventory_movements_ingredient_id_idx" ON "inventory_movements"("ingredient_id");
CREATE INDEX "inventory_movements_batch_id_idx" ON "inventory_movements"("batch_id");
CREATE INDEX "inventory_movements_unit_id_idx" ON "inventory_movements"("unit_id");
CREATE INDEX "inventory_movements_user_id_idx" ON "inventory_movements"("user_id");
CREATE INDEX "inventory_movements_shopping_trip_id_idx" ON "inventory_movements"("shopping_trip_id");
CREATE INDEX "inventory_movements_type_idx" ON "inventory_movements"("type");
CREATE INDEX "inventory_movements_created_at_idx" ON "inventory_movements"("created_at");

CREATE INDEX "shopping_lists_status_idx" ON "shopping_lists"("status");
CREATE INDEX "shopping_lists_planned_date_idx" ON "shopping_lists"("planned_date");
CREATE INDEX "shopping_lists_created_by_id_idx" ON "shopping_lists"("created_by_id");

CREATE INDEX "shopping_list_items_shopping_list_id_idx" ON "shopping_list_items"("shopping_list_id");
CREATE INDEX "shopping_list_items_ingredient_id_idx" ON "shopping_list_items"("ingredient_id");
CREATE INDEX "shopping_list_items_supplier_id_idx" ON "shopping_list_items"("supplier_id");
CREATE INDEX "shopping_list_items_unit_id_idx" ON "shopping_list_items"("unit_id");
CREATE INDEX "shopping_list_items_status_idx" ON "shopping_list_items"("status");

CREATE INDEX "shopping_trips_shopping_list_id_idx" ON "shopping_trips"("shopping_list_id");
CREATE INDEX "shopping_trips_scheduled_at_idx" ON "shopping_trips"("scheduled_at");
CREATE INDEX "shopping_trips_status_idx" ON "shopping_trips"("status");
CREATE INDEX "shopping_trips_responsible_user_id_idx" ON "shopping_trips"("responsible_user_id");

CREATE INDEX "shopping_trip_items_shopping_trip_id_idx" ON "shopping_trip_items"("shopping_trip_id");
CREATE INDEX "shopping_trip_items_shopping_list_item_id_idx" ON "shopping_trip_items"("shopping_list_item_id");
CREATE INDEX "shopping_trip_items_ingredient_id_idx" ON "shopping_trip_items"("ingredient_id");
CREATE INDEX "shopping_trip_items_supplier_id_idx" ON "shopping_trip_items"("supplier_id");
CREATE INDEX "shopping_trip_items_unit_id_idx" ON "shopping_trip_items"("unit_id");
CREATE INDEX "shopping_trip_items_batch_id_idx" ON "shopping_trip_items"("batch_id");

ALTER TABLE "ingredients"
  ADD CONSTRAINT "ingredients_preferred_supplier_id_fkey"
  FOREIGN KEY ("preferred_supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "inventory_batches"
  ADD CONSTRAINT "inventory_batches_ingredient_id_fkey"
  FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "inventory_batches"
  ADD CONSTRAINT "inventory_batches_supplier_id_fkey"
  FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "inventory_batches"
  ADD CONSTRAINT "inventory_batches_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_ingredient_id_fkey"
  FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_batch_id_fkey"
  FOREIGN KEY ("batch_id") REFERENCES "inventory_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_shopping_trip_id_fkey"
  FOREIGN KEY ("shopping_trip_id") REFERENCES "shopping_trips"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shopping_lists"
  ADD CONSTRAINT "shopping_lists_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shopping_list_items"
  ADD CONSTRAINT "shopping_list_items_shopping_list_id_fkey"
  FOREIGN KEY ("shopping_list_id") REFERENCES "shopping_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shopping_list_items"
  ADD CONSTRAINT "shopping_list_items_ingredient_id_fkey"
  FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_list_items"
  ADD CONSTRAINT "shopping_list_items_supplier_id_fkey"
  FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shopping_list_items"
  ADD CONSTRAINT "shopping_list_items_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_trips"
  ADD CONSTRAINT "shopping_trips_shopping_list_id_fkey"
  FOREIGN KEY ("shopping_list_id") REFERENCES "shopping_lists"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shopping_trips"
  ADD CONSTRAINT "shopping_trips_responsible_user_id_fkey"
  FOREIGN KEY ("responsible_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shopping_trip_items"
  ADD CONSTRAINT "shopping_trip_items_shopping_trip_id_fkey"
  FOREIGN KEY ("shopping_trip_id") REFERENCES "shopping_trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shopping_trip_items"
  ADD CONSTRAINT "shopping_trip_items_shopping_list_item_id_fkey"
  FOREIGN KEY ("shopping_list_item_id") REFERENCES "shopping_list_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shopping_trip_items"
  ADD CONSTRAINT "shopping_trip_items_ingredient_id_fkey"
  FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_trip_items"
  ADD CONSTRAINT "shopping_trip_items_supplier_id_fkey"
  FOREIGN KEY ("supplier_id") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "shopping_trip_items"
  ADD CONSTRAINT "shopping_trip_items_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shopping_trip_items"
  ADD CONSTRAINT "shopping_trip_items_batch_id_fkey"
  FOREIGN KEY ("batch_id") REFERENCES "inventory_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ingredients"
  ADD CONSTRAINT "ingredients_physical_quantity_nonnegative_check" CHECK ("physical_quantity" >= 0),
  ADD CONSTRAINT "ingredients_reserved_quantity_nonnegative_check" CHECK ("reserved_quantity" >= 0),
  ADD CONSTRAINT "ingredients_available_quantity_nonnegative_check" CHECK ("physical_quantity" >= "reserved_quantity");

ALTER TABLE "inventory_batches"
  ADD CONSTRAINT "inventory_batches_initial_quantity_positive_check" CHECK ("initial_quantity" > 0),
  ADD CONSTRAINT "inventory_batches_current_quantity_nonnegative_check" CHECK ("current_quantity" >= 0);

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT "inventory_movements_quantity_positive_check" CHECK ("quantity" > 0),
  ADD CONSTRAINT "inventory_movements_converted_quantity_positive_check" CHECK ("converted_quantity" > 0),
  ADD CONSTRAINT "inventory_movements_previous_physical_quantity_nonnegative_check" CHECK ("previous_physical_quantity" >= 0),
  ADD CONSTRAINT "inventory_movements_new_physical_quantity_nonnegative_check" CHECK ("new_physical_quantity" >= 0),
  ADD CONSTRAINT "inventory_movements_previous_reserved_quantity_nonnegative_check" CHECK ("previous_reserved_quantity" >= 0),
  ADD CONSTRAINT "inventory_movements_new_reserved_quantity_nonnegative_check" CHECK ("new_reserved_quantity" >= 0),
  ADD CONSTRAINT "inventory_movements_available_quantity_nonnegative_check" CHECK ("new_physical_quantity" >= "new_reserved_quantity");

ALTER TABLE "shopping_list_items"
  ADD CONSTRAINT "shopping_list_items_quantity_positive_check" CHECK ("quantity" > 0),
  ADD CONSTRAINT "shopping_list_items_purchased_quantity_nonnegative_check" CHECK ("purchased_quantity" >= 0),
  ADD CONSTRAINT "shopping_list_items_purchased_not_above_quantity_check" CHECK ("purchased_quantity" <= "quantity");

ALTER TABLE "shopping_trip_items"
  ADD CONSTRAINT "shopping_trip_items_planned_quantity_positive_check" CHECK ("planned_quantity" > 0),
  ADD CONSTRAINT "shopping_trip_items_purchased_quantity_nonnegative_check" CHECK ("purchased_quantity" >= 0),
  ADD CONSTRAINT "shopping_trip_items_purchased_not_above_planned_check" CHECK ("purchased_quantity" <= "planned_quantity");
