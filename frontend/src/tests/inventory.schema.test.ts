import { describe, expect, it } from "vitest";

import {
  inventoryAlertListResponseSchema,
  inventoryListResponseSchema,
  shoppingListListResponseSchema,
  supplierListResponseSchema,
} from "../validators/inventory.schema";

const unit = {
  id: "11111111-1111-4111-8111-111111111111",
  code: "G",
  name: "Grama",
  symbol: "g",
  dimension: "MASS",
};

describe("inventory schemas", () => {
  it("valida respostas de estoque, alertas, fornecedores e compras", () => {
    expect(() =>
      inventoryListResponseSchema.parse({
        data: [
          {
            id: "22222222-2222-4222-8222-222222222222",
            name: "Farinha",
            category: "Secos",
            status: "ACTIVE",
            defaultUnit: unit,
            preferredSupplier: null,
            physicalQuantity: 1000,
            reservedQuantity: 0,
            availableQuantity: 1000,
            minimumQuantity: 500,
            idealQuantity: 2000,
            isBelowMinimum: false,
            isBelowIdeal: true,
          },
        ],
        message: "ok",
      }),
    ).not.toThrow();

    expect(() =>
      inventoryAlertListResponseSchema.parse({
        data: [
          {
            type: "BELOW_IDEAL",
            severity: "WARNING",
            ingredientId: "22222222-2222-4222-8222-222222222222",
            ingredientName: "Farinha",
            message: "Farinha esta abaixo do estoque ideal.",
          },
        ],
        message: "ok",
      }),
    ).not.toThrow();

    expect(() =>
      supplierListResponseSchema.parse({
        data: [
          {
            id: "33333333-3333-4333-8333-333333333333",
            name: "Mercado Central",
            phone: null,
            email: null,
            notes: null,
            status: "ACTIVE",
            preferredIngredientsCount: 0,
            batchesCount: 0,
            shoppingItemsCount: 0,
          },
        ],
        message: "ok",
      }),
    ).not.toThrow();

    expect(() =>
      shoppingListListResponseSchema.parse({
        data: [
          {
            id: "44444444-4444-4444-8444-444444444444",
            status: "OPEN",
            plannedDate: null,
            notes: null,
            items: [],
          },
        ],
        message: "ok",
      }),
    ).not.toThrow();
  });
});
