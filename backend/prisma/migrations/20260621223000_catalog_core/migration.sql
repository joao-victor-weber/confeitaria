CREATE TYPE "EntityStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "UnitDimension" AS ENUM ('MASS', 'VOLUME', 'COUNT', 'PACKAGE');
CREATE TYPE "ProductComplexity" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "ProductRecipeRole" AS ENUM ('MAIN', 'COMPLEMENTARY');

CREATE TABLE "customers" (
  "id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "phone" VARCHAR(40) NOT NULL,
  "email" VARCHAR(255),
  "cpf" VARCHAR(20),
  "birth_date" DATE,
  "street" VARCHAR(180),
  "number" VARCHAR(30),
  "complement" VARCHAR(120),
  "city" VARCHAR(120),
  "state" VARCHAR(2),
  "zip_code" VARCHAR(20),
  "notes" TEXT,
  "preferences" TEXT,
  "dietary_restrictions" TEXT,
  "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "measurement_units" (
  "id" UUID NOT NULL,
  "code" VARCHAR(20) NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "symbol" VARCHAR(20) NOT NULL,
  "dimension" "UnitDimension" NOT NULL,
  "is_base" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "measurement_units_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "unit_conversions" (
  "id" UUID NOT NULL,
  "from_unit_id" UUID NOT NULL,
  "to_unit_id" UUID NOT NULL,
  "factor" DECIMAL(18,6) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "unit_conversions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ingredients" (
  "id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "category" VARCHAR(100),
  "default_unit_id" UUID NOT NULL,
  "minimum_quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "ideal_quantity" DECIMAL(14,3),
  "average_price" DECIMAL(12,2),
  "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "ingredients_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ingredient_unit_conversions" (
  "id" UUID NOT NULL,
  "ingredient_id" UUID NOT NULL,
  "from_unit_id" UUID NOT NULL,
  "to_unit_id" UUID NOT NULL,
  "factor" DECIMAL(18,6) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ingredient_unit_conversions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "products" (
  "id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "category" VARCHAR(100) NOT NULL,
  "description" TEXT,
  "size" VARCHAR(80),
  "weight" VARCHAR(80),
  "flavor" VARCHAR(120),
  "dough_type" VARCHAR(120),
  "filling_type" VARCHAR(120),
  "frosting_type" VARCHAR(120),
  "servings" INTEGER,
  "base_price" DECIMAL(12,2) NOT NULL,
  "production_time_minutes" INTEGER NOT NULL DEFAULT 0,
  "complexity" "ProductComplexity" NOT NULL DEFAULT 'MEDIUM',
  "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "product_recipes" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "recipe_id" UUID NOT NULL,
  "recipe_role" "ProductRecipeRole" NOT NULL DEFAULT 'MAIN',
  "quantity_factor" DECIMAL(12,3) NOT NULL DEFAULT 1,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_recipes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "recipes" (
  "id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "category" VARCHAR(100) NOT NULL,
  "description" TEXT,
  "current_version_id" UUID,
  "status" "EntityStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "deleted_at" TIMESTAMP(3),
  CONSTRAINT "recipes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "recipe_versions" (
  "id" UUID NOT NULL,
  "recipe_id" UUID NOT NULL,
  "version" INTEGER NOT NULL,
  "instructions" TEXT,
  "yield_quantity" DECIMAL(12,3) NOT NULL,
  "yield_unit_id" UUID NOT NULL,
  "preparation_time_minutes" INTEGER NOT NULL DEFAULT 0,
  "oven_time_minutes" INTEGER NOT NULL DEFAULT 0,
  "refrigeration_time_minutes" INTEGER NOT NULL DEFAULT 0,
  "rest_time_minutes" INTEGER NOT NULL DEFAULT 0,
  "cost_amount" DECIMAL(12,2),
  "created_by_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "recipe_versions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "recipe_ingredients" (
  "id" UUID NOT NULL,
  "recipe_version_id" UUID NOT NULL,
  "ingredient_id" UUID NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "unit_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "recipe_ingredients_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "customers_cpf_key" ON "customers"("cpf");
CREATE INDEX "customers_name_idx" ON "customers"("name");
CREATE INDEX "customers_phone_idx" ON "customers"("phone");
CREATE INDEX "customers_email_idx" ON "customers"("email");
CREATE INDEX "customers_status_idx" ON "customers"("status");

CREATE UNIQUE INDEX "measurement_units_code_key" ON "measurement_units"("code");
CREATE INDEX "measurement_units_dimension_idx" ON "measurement_units"("dimension");

CREATE UNIQUE INDEX "unit_conversions_from_unit_id_to_unit_id_key" ON "unit_conversions"("from_unit_id", "to_unit_id");
CREATE INDEX "unit_conversions_to_unit_id_idx" ON "unit_conversions"("to_unit_id");

CREATE INDEX "ingredients_name_idx" ON "ingredients"("name");
CREATE INDEX "ingredients_category_idx" ON "ingredients"("category");
CREATE INDEX "ingredients_status_idx" ON "ingredients"("status");
CREATE INDEX "ingredients_default_unit_id_idx" ON "ingredients"("default_unit_id");

CREATE UNIQUE INDEX "ingredient_unit_conversions_ingredient_id_from_unit_id_to_unit_id_key"
  ON "ingredient_unit_conversions"("ingredient_id", "from_unit_id", "to_unit_id");
CREATE INDEX "ingredient_unit_conversions_from_unit_id_idx" ON "ingredient_unit_conversions"("from_unit_id");
CREATE INDEX "ingredient_unit_conversions_to_unit_id_idx" ON "ingredient_unit_conversions"("to_unit_id");

CREATE INDEX "products_name_idx" ON "products"("name");
CREATE INDEX "products_category_idx" ON "products"("category");
CREATE INDEX "products_status_idx" ON "products"("status");

CREATE UNIQUE INDEX "product_recipes_product_id_recipe_id_recipe_role_key" ON "product_recipes"("product_id", "recipe_id", "recipe_role");
CREATE INDEX "product_recipes_recipe_id_idx" ON "product_recipes"("recipe_id");

CREATE UNIQUE INDEX "recipes_current_version_id_key" ON "recipes"("current_version_id");
CREATE INDEX "recipes_name_idx" ON "recipes"("name");
CREATE INDEX "recipes_category_idx" ON "recipes"("category");
CREATE INDEX "recipes_status_idx" ON "recipes"("status");

CREATE UNIQUE INDEX "recipe_versions_recipe_id_version_key" ON "recipe_versions"("recipe_id", "version");
CREATE INDEX "recipe_versions_yield_unit_id_idx" ON "recipe_versions"("yield_unit_id");
CREATE INDEX "recipe_versions_created_by_id_idx" ON "recipe_versions"("created_by_id");

CREATE INDEX "recipe_ingredients_recipe_version_id_idx" ON "recipe_ingredients"("recipe_version_id");
CREATE INDEX "recipe_ingredients_ingredient_id_idx" ON "recipe_ingredients"("ingredient_id");
CREATE INDEX "recipe_ingredients_unit_id_idx" ON "recipe_ingredients"("unit_id");

ALTER TABLE "unit_conversions"
  ADD CONSTRAINT "unit_conversions_from_unit_id_fkey"
  FOREIGN KEY ("from_unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "unit_conversions"
  ADD CONSTRAINT "unit_conversions_to_unit_id_fkey"
  FOREIGN KEY ("to_unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ingredients"
  ADD CONSTRAINT "ingredients_default_unit_id_fkey"
  FOREIGN KEY ("default_unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ingredient_unit_conversions"
  ADD CONSTRAINT "ingredient_unit_conversions_ingredient_id_fkey"
  FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ingredient_unit_conversions"
  ADD CONSTRAINT "ingredient_unit_conversions_from_unit_id_fkey"
  FOREIGN KEY ("from_unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ingredient_unit_conversions"
  ADD CONSTRAINT "ingredient_unit_conversions_to_unit_id_fkey"
  FOREIGN KEY ("to_unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "product_recipes"
  ADD CONSTRAINT "product_recipes_product_id_fkey"
  FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product_recipes"
  ADD CONSTRAINT "product_recipes_recipe_id_fkey"
  FOREIGN KEY ("recipe_id") REFERENCES "recipes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "recipe_versions"
  ADD CONSTRAINT "recipe_versions_recipe_id_fkey"
  FOREIGN KEY ("recipe_id") REFERENCES "recipes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "recipe_versions"
  ADD CONSTRAINT "recipe_versions_yield_unit_id_fkey"
  FOREIGN KEY ("yield_unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "recipe_versions"
  ADD CONSTRAINT "recipe_versions_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "recipes"
  ADD CONSTRAINT "recipes_current_version_id_fkey"
  FOREIGN KEY ("current_version_id") REFERENCES "recipe_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "recipe_ingredients"
  ADD CONSTRAINT "recipe_ingredients_recipe_version_id_fkey"
  FOREIGN KEY ("recipe_version_id") REFERENCES "recipe_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "recipe_ingredients"
  ADD CONSTRAINT "recipe_ingredients_ingredient_id_fkey"
  FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "recipe_ingredients"
  ADD CONSTRAINT "recipe_ingredients_unit_id_fkey"
  FOREIGN KEY ("unit_id") REFERENCES "measurement_units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
