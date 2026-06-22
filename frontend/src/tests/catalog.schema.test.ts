import { describe, expect, it } from "vitest";

import {
  customerListResponseSchema,
  ingredientListResponseSchema,
  recipeResponseSchema,
  unitConversionResponseSchema,
} from "../validators/catalog.schema";

describe("catalog schemas", () => {
  it("valida listas de clientes e ingredientes", () => {
    expect(
      customerListResponseSchema.parse({
        data: [
          {
            id: "0c63f9a2-2a7f-4ad8-b877-3df40f5f8a3b",
            name: "Maria",
            phone: "11999990000",
            email: "maria@example.com",
            status: "ACTIVE",
          },
        ],
        message: "ok",
      }).data[0]?.name,
    ).toBe("Maria");

    expect(
      ingredientListResponseSchema.parse({
        data: [
          {
            id: "6521f7b8-0efd-439a-9368-63077d89636d",
            name: "Farinha",
            category: "Secos",
            defaultUnit: {
              id: "4fa3c890-9e20-4081-90d0-9d2b355ff62d",
              code: "G",
              name: "Grama",
              symbol: "g",
              dimension: "MASS",
            },
            minimumQuantity: 1000,
            status: "ACTIVE",
          },
        ],
        message: "ok",
      }).data[0]?.defaultUnit.code,
    ).toBe("G");
  });

  it("valida receita versionada e conversao de unidade", () => {
    const recipe = recipeResponseSchema.parse({
      data: {
        id: "b7f16f4c-3f07-4db8-a957-035251fd68a9",
        name: "Massa",
        category: "Biscoitos",
        status: "ACTIVE",
        currentVersion: {
          id: "f5d675f6-4e13-4439-82df-9d4ad4f6fef7",
          version: 1,
          yieldQuantity: 30,
          yieldUnit: {
            id: "6fcf59c3-af08-4525-bd77-ad3929c2a736",
            code: "UNIT",
            name: "Unidade",
            symbol: "un",
            dimension: "COUNT",
          },
          ingredients: [],
        },
      },
      message: "ok",
    });

    const conversion = unitConversionResponseSchema.parse({
      data: {
        quantity: 2,
        convertedQuantity: 2000,
        source: "GLOBAL",
        fromUnit: {
          id: "7db35d53-2ee9-4b71-af40-0f23ff432f3e",
          code: "KG",
          name: "Quilograma",
          symbol: "kg",
          dimension: "MASS",
        },
        toUnit: {
          id: "38ddf754-a6d5-4f5b-95b0-61a61f09d974",
          code: "G",
          name: "Grama",
          symbol: "g",
          dimension: "MASS",
        },
      },
      message: "ok",
    });

    expect(recipe.data.currentVersion?.version).toBe(1);
    expect(conversion.data.convertedQuantity).toBe(2000);
  });
});
