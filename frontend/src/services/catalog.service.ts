import { api } from "./api";
import {
  customerListResponseSchema,
  customerResponseSchema,
  ingredientListResponseSchema,
  ingredientResponseSchema,
  productListResponseSchema,
  productResponseSchema,
  recipeListResponseSchema,
  recipeResponseSchema,
  unitConversionResponseSchema,
  unitListResponseSchema,
  type Customer,
  type Ingredient,
  type Product,
  type Recipe,
  type Unit,
} from "../validators/catalog.schema";

export async function listUnits(): Promise<Unit[]> {
  const response = await api.get<unknown>("/units");
  return unitListResponseSchema.parse(response.data).data;
}

export async function convertUnits(input: {
  quantity: number;
  fromUnitCode: string;
  toUnitCode: string;
  ingredientId?: string;
}): Promise<number> {
  const response = await api.post<unknown>("/units/convert", input);
  return unitConversionResponseSchema.parse(response.data).data.convertedQuantity;
}

export async function listCustomers(): Promise<Customer[]> {
  const response = await api.get<unknown>("/customers");
  return customerListResponseSchema.parse(response.data).data;
}

export async function createCustomer(input: {
  name: string;
  phone: string;
  email?: string;
}): Promise<Customer> {
  const response = await api.post<unknown>("/customers", input);
  return customerResponseSchema.parse(response.data).data;
}

export async function listIngredients(): Promise<Ingredient[]> {
  const response = await api.get<unknown>("/ingredients");
  return ingredientListResponseSchema.parse(response.data).data;
}

export async function createIngredient(input: {
  name: string;
  category?: string;
  defaultUnitCode: string;
  minimumQuantity: number;
}): Promise<Ingredient> {
  const response = await api.post<unknown>("/ingredients", input);
  return ingredientResponseSchema.parse(response.data).data;
}

export async function listRecipes(): Promise<Recipe[]> {
  const response = await api.get<unknown>("/recipes");
  return recipeListResponseSchema.parse(response.data).data;
}

export async function createRecipe(input: {
  name: string;
  category: string;
  version: {
    yieldQuantity: number;
    yieldUnitCode: string;
    preparationTimeMinutes: number;
    ingredients: Array<{
      ingredientId: string;
      quantity: number;
      unitCode: string;
    }>;
  };
}): Promise<Recipe> {
  const response = await api.post<unknown>("/recipes", input);
  return recipeResponseSchema.parse(response.data).data;
}

export async function createRecipeVersion(input: {
  recipeId: string;
  yieldQuantity: number;
  yieldUnitCode: string;
  preparationTimeMinutes: number;
  ingredientId: string;
  quantity: number;
  unitCode: string;
}): Promise<Recipe> {
  const response = await api.post<unknown>(`/recipes/${input.recipeId}/versions`, {
    yieldQuantity: input.yieldQuantity,
    yieldUnitCode: input.yieldUnitCode,
    preparationTimeMinutes: input.preparationTimeMinutes,
    ingredients: [
      {
        ingredientId: input.ingredientId,
        quantity: input.quantity,
        unitCode: input.unitCode,
      },
    ],
  });
  return recipeResponseSchema.parse(response.data).data;
}

export async function listProducts(): Promise<Product[]> {
  const response = await api.get<unknown>("/products");
  return productListResponseSchema.parse(response.data).data;
}

export async function createProduct(input: {
  name: string;
  category: string;
  basePrice: number;
  productionTimeMinutes: number;
  recipeId?: string;
}): Promise<Product> {
  const response = await api.post<unknown>("/products", {
    name: input.name,
    category: input.category,
    basePrice: input.basePrice,
    productionTimeMinutes: input.productionTimeMinutes,
    recipes: input.recipeId
      ? [
          {
            recipeId: input.recipeId,
            recipeRole: "MAIN",
            quantityFactor: 1,
          },
        ]
      : [],
  });
  return productResponseSchema.parse(response.data).data;
}
