import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { calculateIngredientAvailability } from "../src/services/orders.service";

describe("Order rules", () => {
  it("calcula disponibilidade de ingrediente ignorando estoque reservado e vencido", () => {
    const available = calculateIngredientAvailability({
      physicalQuantity: new Prisma.Decimal(1000),
      reservedQuantity: new Prisma.Decimal(300),
      expiredQuantity: new Prisma.Decimal(200),
    });

    expect(available.toNumber()).toBe(500);
  });

  it("nunca retorna disponibilidade negativa para simulacao", () => {
    const available = calculateIngredientAvailability({
      physicalQuantity: new Prisma.Decimal(100),
      reservedQuantity: new Prisma.Decimal(300),
      expiredQuantity: new Prisma.Decimal(50),
    });

    expect(available.toNumber()).toBe(0);
  });
});
