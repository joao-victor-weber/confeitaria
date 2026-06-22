import { describe, expect, it } from "vitest";

import { healthResponseSchema } from "../validators/health.schema";

describe("healthResponseSchema", () => {
  it("valida a resposta do endpoint de saude", () => {
    const parsed = healthResponseSchema.parse({
      data: {
        status: "ok",
        service: "amor-e-biscoito-api",
        environment: "test",
        uptimeSeconds: 1,
        timestamp: "2026-06-21T12:00:00.000Z",
      },
      message: "API operacional.",
    });

    expect(parsed.data.status).toBe("ok");
  });
});
