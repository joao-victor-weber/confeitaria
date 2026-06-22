import { z } from "zod";

const unitSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  symbol: z.string(),
  dimension: z.string(),
});

export const customerSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  status: z.string(),
});

export const ingredientSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  category: z.string().nullable(),
  defaultUnit: unitSchema,
  minimumQuantity: z.number().nullable(),
  status: z.string(),
});

export const recipeSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  category: z.string(),
  status: z.string(),
  currentVersion: z
    .object({
      id: z.string().uuid(),
      version: z.number(),
      yieldQuantity: z.number().nullable(),
      yieldUnit: unitSchema,
      ingredients: z.array(
        z.object({
          ingredientId: z.string().uuid(),
          ingredientName: z.string(),
          quantity: z.number().nullable(),
          unit: unitSchema,
        }),
      ),
    })
    .nullable(),
});

export const productSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  category: z.string(),
  basePrice: z.number().nullable(),
  productionTimeMinutes: z.number(),
  status: z.string(),
  recipes: z.array(
    z.object({
      recipeId: z.string().uuid(),
      recipeName: z.string(),
      recipeRole: z.string(),
    }),
  ),
});

export const listResponse = <TItem extends z.ZodTypeAny>(itemSchema: TItem) =>
  z.object({
    data: z.array(itemSchema),
    message: z.string(),
  });

export const itemResponse = <TItem extends z.ZodTypeAny>(itemSchema: TItem) =>
  z.object({
    data: itemSchema,
    message: z.string(),
  });

export const unitListResponseSchema = listResponse(unitSchema);
export const customerListResponseSchema = listResponse(customerSchema);
export const customerResponseSchema = itemResponse(customerSchema);
export const ingredientListResponseSchema = listResponse(ingredientSchema);
export const ingredientResponseSchema = itemResponse(ingredientSchema);
export const recipeListResponseSchema = listResponse(recipeSchema);
export const recipeResponseSchema = itemResponse(recipeSchema);
export const productListResponseSchema = listResponse(productSchema);
export const productResponseSchema = itemResponse(productSchema);

export const unitConversionResponseSchema = z.object({
  data: z.object({
    quantity: z.number(),
    convertedQuantity: z.number(),
    fromUnit: unitSchema,
    toUnit: unitSchema,
    source: z.string(),
  }),
  message: z.string(),
});

export type Unit = z.infer<typeof unitSchema>;
export type Customer = z.infer<typeof customerSchema>;
export type Ingredient = z.infer<typeof ingredientSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
export type Product = z.infer<typeof productSchema>;
