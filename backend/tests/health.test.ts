import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../src/app";

describe("GET /api/health", () => {
  it("retorna o status operacional da API", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      data: {
        status: "ok",
        service: "amor-e-biscoito-api",
      },
      message: "API operacional.",
    });
    expect(typeof response.body.data.timestamp).toBe("string");
    expect(typeof response.body.data.uptimeSeconds).toBe("number");
  });
});
