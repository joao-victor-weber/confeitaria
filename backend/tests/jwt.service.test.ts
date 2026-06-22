import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";

import { env } from "../src/config/env";
import { AppError } from "../src/errors/app-error";
import { verifyAccessToken } from "../src/services/jwt.service";

describe("jwt.service", () => {
  it("rejeita token de acesso expirado", () => {
    const expiredToken = jwt.sign(
      {
        roles: ["administrador"],
        permissions: ["users:manage"],
      },
      env.JWT_SECRET,
      {
        subject: "0c63f9a2-2a7f-4ad8-b877-3df40f5f8a3b",
        expiresIn: "-1s",
      },
    );

    expect(() => verifyAccessToken(expiredToken)).toThrow(AppError);
  });
});
