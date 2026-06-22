import { describe, expect, it } from "vitest";

import { orderResponseSchema, orderSimulationResponseSchema } from "../validators/orders.schema";

const unit = {
  id: "11111111-1111-4111-8111-111111111111",
  code: "G",
  name: "Grama",
  symbol: "g",
  dimension: "MASS",
};

describe("orders schemas", () => {
  it("valida respostas de simulacao e pedido", () => {
    expect(() =>
      orderSimulationResponseSchema.parse({
        data: {
          totalAmount: 30,
          productionMinutes: 60,
          ingredients: [
            {
              ingredientId: "22222222-2222-4222-8222-222222222222",
              ingredientName: "Farinha",
              unit,
              requiredQuantity: 600,
              physicalQuantity: 1000,
              reservedQuantity: 0,
              expiredQuantity: 0,
              availableQuantity: 1000,
              reservedNowQuantity: 600,
              missingQuantity: 0,
            },
          ],
          delivery: {
            status: "CALCULATED",
            minimumDeliveryAt: "2026-07-01T12:00:00.000Z",
            predictedDeliveryAt: "2026-07-10T12:00:00.000Z",
            nextShoppingTripAt: null,
            reasons: [],
            productionPlan: [],
          },
        },
        message: "ok",
      }),
    ).not.toThrow();

    expect(() =>
      orderResponseSchema.parse({
        data: {
          id: "33333333-3333-4333-8333-333333333333",
          number: 1,
          status: "CONFIRMED",
          paymentStatus: "NOT_PAID",
          requestedDeliveryAt: null,
          minimumDeliveryAt: null,
          predictedDeliveryAt: null,
          confirmedDeliveryAt: null,
          deliveryDateStatus: "CONFIRMED",
          totalAmount: 30,
          productionMinutes: 60,
          notes: null,
          customer: null,
          items: [
            {
              id: "44444444-4444-4444-8444-444444444444",
              productId: "55555555-5555-4555-8555-555555555555",
              productName: "Biscoito",
              recipeVersionId: "66666666-6666-4666-8666-666666666666",
              quantity: 1,
              unitPrice: 30,
              totalPrice: 30,
              customDescription: null,
            },
          ],
          reservations: [],
          productionSchedules: [],
        },
        message: "ok",
      }),
    ).not.toThrow();
  });
});
