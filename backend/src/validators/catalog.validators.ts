import { z } from "zod";

const uuidSchema = z.string().uuid();
const decimalInputSchema = z.coerce.number().finite().nonnegative();
const positiveDecimalInputSchema = z.coerce.number().finite().positive();
const optionalTextSchema = z.string().trim().min(1).optional();
const statusSchema = z.enum(["ACTIVE", "INACTIVE"]);

export const idParamSchema = z.object({
  id: uuidSchema,
});

export const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: statusSchema.optional(),
});

export const unitCodeSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .transform((value) => value.toUpperCase());

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(6).max(40),
  email: z.string().trim().email().optional().or(z.literal("").transform(() => undefined)),
  cpf: optionalTextSchema,
  birthDate: z.string().date().optional(),
  street: optionalTextSchema,
  number: optionalTextSchema,
  complement: optionalTextSchema,
  city: optionalTextSchema,
  state: z.string().trim().length(2).optional(),
  zipCode: optionalTextSchema,
  notes: optionalTextSchema,
  preferences: optionalTextSchema,
  dietaryRestrictions: optionalTextSchema,
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const createUnitSchema = z.object({
  code: unitCodeSchema,
  name: z.string().trim().min(2).max(80),
  symbol: z.string().trim().min(1).max(20),
  dimension: z.enum(["MASS", "VOLUME", "COUNT", "PACKAGE"]),
  isBase: z.boolean().default(false),
});

export const convertUnitSchema = z.object({
  quantity: positiveDecimalInputSchema,
  fromUnitCode: unitCodeSchema,
  toUnitCode: unitCodeSchema,
  ingredientId: uuidSchema.optional(),
});

export const createIngredientSchema = z.object({
  name: z.string().trim().min(2).max(160),
  category: optionalTextSchema,
  defaultUnitCode: unitCodeSchema,
  minimumQuantity: decimalInputSchema.default(0),
  idealQuantity: decimalInputSchema.optional(),
  averagePrice: decimalInputSchema.optional(),
});

export const updateIngredientSchema = createIngredientSchema.partial();

export const createIngredientUnitConversionSchema = z.object({
  fromUnitCode: unitCodeSchema,
  toUnitCode: unitCodeSchema,
  factor: positiveDecimalInputSchema,
});

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(100),
  description: optionalTextSchema,
  size: optionalTextSchema,
  weight: optionalTextSchema,
  flavor: optionalTextSchema,
  doughType: optionalTextSchema,
  fillingType: optionalTextSchema,
  frostingType: optionalTextSchema,
  servings: z.coerce.number().int().positive().optional(),
  basePrice: decimalInputSchema,
  productionTimeMinutes: z.coerce.number().int().nonnegative().default(0),
  complexity: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  recipes: z
    .array(
      z.object({
        recipeId: uuidSchema,
        recipeRole: z.enum(["MAIN", "COMPLEMENTARY"]).default("MAIN"),
        quantityFactor: positiveDecimalInputSchema.default(1),
      }),
    )
    .default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const recipeIngredientSchema = z.object({
  ingredientId: uuidSchema,
  quantity: positiveDecimalInputSchema,
  unitCode: unitCodeSchema,
});

export const recipeVersionInputSchema = z.object({
  instructions: optionalTextSchema,
  yieldQuantity: positiveDecimalInputSchema,
  yieldUnitCode: unitCodeSchema,
  preparationTimeMinutes: z.coerce.number().int().nonnegative().default(0),
  ovenTimeMinutes: z.coerce.number().int().nonnegative().default(0),
  refrigerationTimeMinutes: z.coerce.number().int().nonnegative().default(0),
  restTimeMinutes: z.coerce.number().int().nonnegative().default(0),
  costAmount: decimalInputSchema.optional(),
  ingredients: z.array(recipeIngredientSchema).default([]),
});

export const createRecipeSchema = z.object({
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(100),
  description: optionalTextSchema,
  version: recipeVersionInputSchema,
});

export const updateRecipeSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  category: z.string().trim().min(2).max(100).optional(),
  description: optionalTextSchema,
  status: statusSchema.optional(),
  version: recipeVersionInputSchema.optional(),
});

export const createRecipeVersionSchema = recipeVersionInputSchema;

export type ListQuery = z.infer<typeof listQuerySchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CreateUnitInput = z.infer<typeof createUnitSchema>;
export type ConvertUnitInput = z.infer<typeof convertUnitSchema>;
export type CreateIngredientInput = z.infer<typeof createIngredientSchema>;
export type UpdateIngredientInput = z.infer<typeof updateIngredientSchema>;
export type CreateIngredientUnitConversionInput = z.infer<
  typeof createIngredientUnitConversionSchema
>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;
export type UpdateRecipeInput = z.infer<typeof updateRecipeSchema>;
export type CreateRecipeVersionInput = z.infer<typeof createRecipeVersionSchema>;
