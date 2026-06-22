import { describe, expect, it } from "vitest";

import { calculateConvertedQuantity } from "../src/utils/unit-conversion";

describe("calculateConvertedQuantity", () => {
  it("converte quilogramas para gramas usando fator global", () => {
    expect(calculateConvertedQuantity(2.5, 1000)).toBe(2500);
  });

  it("converte duzias para unidades usando fator global", () => {
    expect(calculateConvertedQuantity(3, 12)).toBe(36);
  });
});
