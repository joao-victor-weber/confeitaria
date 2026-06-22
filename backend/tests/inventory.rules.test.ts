import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { calculateAvailableQuantity } from "../src/services/inventory.service";

describe("Inventory rules", () => {
  it("calcula quantidade disponivel como fisica menos reservada", () => {
    expect(
      calculateAvailableQuantity({
        physicalQuantity: new Prisma.Decimal(1500),
        reservedQuantity: new Prisma.Decimal(250),
      }),
    ).toBe(1250);
  });

  it("permite quantidade disponivel zero sem ficar negativa", () => {
    expect(
      calculateAvailableQuantity({
        physicalQuantity: new Prisma.Decimal(500),
        reservedQuantity: new Prisma.Decimal(500),
      }),
    ).toBe(0);
  });
});
