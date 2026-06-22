import { describe, expect, it } from "vitest";

import { authUserResponseSchema, loginFormSchema } from "../validators/auth.schema";

describe("auth schemas", () => {
  it("normaliza credenciais de login", () => {
    const parsed = loginFormSchema.parse({
      email: "ADMIN@AMOREBISCOITO.LOCAL ",
      password: "SenhaForte123",
    });

    expect(parsed.email).toBe("admin@amorebiscoito.local");
  });

  it("valida resposta do usuario autenticado", () => {
    const parsed = authUserResponseSchema.parse({
      data: {
        user: {
          id: "0c63f9a2-2a7f-4ad8-b877-3df40f5f8a3b",
          name: "Administrador",
          email: "admin@amorebiscoito.local",
          status: "ACTIVE",
          roles: [
            {
              id: "6521f7b8-0efd-439a-9368-63077d89636d",
              name: "Administrador",
              slug: "administrador",
              permissions: ["users:manage"],
            },
          ],
          permissions: ["users:manage"],
        },
      },
      message: "Usuario autenticado.",
    });

    expect(parsed.data.user.roles[0]?.slug).toBe("administrador");
  });
});
