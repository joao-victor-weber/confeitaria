import { randomUUID } from "crypto";

import { describe, expect, it } from "vitest";

import { AuthService } from "../src/services/auth.service";
import { hashPassword } from "../src/services/password.service";
import type { AuthRepository, AuthSessionRecord, AuthUserRecord } from "../src/types/auth";

function createRepository(user: AuthUserRecord): AuthRepository {
  const sessions = new Map<string, AuthSessionRecord>();

  return {
    async findUserByEmail(email) {
      return user.email === email ? user : null;
    },
    async findUserById(userId) {
      return user.id === userId ? user : null;
    },
    async updateLastLoginAt() {
      return;
    },
    async createSession(input) {
      const session = {
        ...input,
        revokedAt: null,
      };
      sessions.set(session.id, session);
      return session;
    },
    async findSessionById(sessionId) {
      return sessions.get(sessionId) ?? null;
    },
    async revokeSession(sessionId, date) {
      const session = sessions.get(sessionId);

      if (session) {
        sessions.set(sessionId, {
          ...session,
          revokedAt: date,
        });
      }
    },
  };
}

async function createActiveUser(): Promise<AuthUserRecord> {
  return {
    id: randomUUID(),
    name: "Admin Teste",
    email: "admin@test.local",
    passwordHash: await hashPassword("SenhaForte123"),
    status: "ACTIVE",
    deletedAt: null,
    roles: [
      {
        id: randomUUID(),
        name: "Administrador",
        slug: "administrador",
        permissions: ["users:manage"],
      },
    ],
    permissions: ["users:manage"],
  };
}

describe("AuthService", () => {
  it("autentica usuario ativo e retorna tokens sem expor hash de senha", async () => {
    const user = await createActiveUser();
    const service = new AuthService(createRepository(user));

    const result = await service.login({
      email: "admin@test.local",
      password: "SenhaForte123",
    });

    expect(result.user.email).toBe("admin@test.local");
    expect(result.user.roles[0]?.slug).toBe("administrador");
    expect(result.tokens.accessToken.length).toBeGreaterThan(20);
    expect(result.tokens.refreshToken.length).toBeGreaterThan(20);
    expect("passwordHash" in result.user).toBe(false);
  });

  it("rejeita senha incorreta", async () => {
    const user = await createActiveUser();
    const service = new AuthService(createRepository(user));

    await expect(
      service.login({
        email: "admin@test.local",
        password: "senha-errada",
      }),
    ).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
      statusCode: 401,
    });
  });
});
