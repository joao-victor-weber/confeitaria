import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { authCookieNames } from "../src/config/auth-cookies";
import { app } from "../src/app";
import { prisma } from "../src/database/prisma";
import { errorMiddleware } from "../src/middlewares/error.middleware";
import { authenticate, authorizeRoles } from "../src/middlewares/auth.middleware";
import { hashPassword } from "../src/services/password.service";

const adminEmail = "admin.integration@test.local";
const attendeeEmail = "atendente.integration@test.local";
const password = "SenhaForte123";

function normalizeSetCookieHeader(setCookie: string[] | string | undefined): string[] {
  if (!setCookie) {
    return [];
  }

  return Array.isArray(setCookie) ? setCookie : [setCookie];
}

async function resetAuthTables(): Promise<void> {
  await prisma.inventoryMovement.deleteMany();
  await prisma.shoppingItemOrder.deleteMany();
  await prisma.productionSchedule.deleteMany();
  await prisma.inventoryReservation.deleteMany();
  await prisma.orderStatusHistory.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.shoppingTripItem.deleteMany();
  await prisma.shoppingTrip.deleteMany();
  await prisma.shoppingListItem.deleteMany();
  await prisma.shoppingList.deleteMany();
  await prisma.inventoryBatch.deleteMany();
  await prisma.productRecipe.deleteMany();
  await prisma.recipeIngredient.deleteMany();
  await prisma.recipe.updateMany({
    data: {
      currentVersionId: null,
    },
  });
  await prisma.recipeVersion.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.ingredientUnitConversion.deleteMany();
  await prisma.ingredient.deleteMany();
  await prisma.unitConversion.deleteMany();
  await prisma.measurementUnit.deleteMany();
  await prisma.product.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.authSession.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.productionCapacityDay.deleteMany();
}

async function seedAuthScenario(): Promise<void> {
  const permission = await prisma.permission.create({
    data: {
      code: "users:manage",
      description: "Gerenciar usuarios",
    },
  });

  const adminRole = await prisma.role.create({
    data: {
      name: "Administrador",
      slug: "administrador",
      description: "Acesso total",
    },
  });

  const attendeeRole = await prisma.role.create({
    data: {
      name: "Atendente",
      slug: "atendente",
      description: "Atendimento",
    },
  });

  await prisma.rolePermission.create({
    data: {
      roleId: adminRole.id,
      permissionId: permission.id,
    },
  });

  const passwordHash = await hashPassword(password);

  const admin = await prisma.user.create({
    data: {
      name: "Admin Integracao",
      email: adminEmail,
      passwordHash,
      status: "ACTIVE",
    },
  });

  const attendee = await prisma.user.create({
    data: {
      name: "Atendente Integracao",
      email: attendeeEmail,
      passwordHash,
      status: "ACTIVE",
    },
  });

  await prisma.userRole.createMany({
    data: [
      {
        userId: admin.id,
        roleId: adminRole.id,
      },
      {
        userId: attendee.id,
        roleId: attendeeRole.id,
      },
    ],
  });
}

describe("Auth API", () => {
  beforeEach(async () => {
    await resetAuthTables();
    await seedAuthScenario();
  });

  afterAll(async () => {
    await resetAuthTables();
    await prisma.$disconnect();
  });

  it("realiza login, grava cookies HTTP-only e consulta o usuario autenticado", async () => {
    const loginResponse = await request(app).post("/api/auth/login").send({
      email: adminEmail,
      password,
    });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.data.user).toMatchObject({
      email: adminEmail,
      roles: [
        {
          slug: "administrador",
        },
      ],
    });
    expect("passwordHash" in loginResponse.body.data.user).toBe(false);

    const cookies = normalizeSetCookieHeader(loginResponse.headers["set-cookie"]);
    expect(cookies.some((cookie) => cookie.startsWith(authCookieNames.accessToken))).toBe(true);
    expect(cookies.some((cookie) => cookie.startsWith(authCookieNames.refreshToken))).toBe(true);
    expect(cookies.every((cookie) => cookie.includes("HttpOnly"))).toBe(true);

    const meResponse = await request(app).get("/api/auth/me").set("Cookie", cookies);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.user.email).toBe(adminEmail);
  });

  it("rejeita senha invalida", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: adminEmail,
      password: "SenhaErrada123",
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rejeita usuario inativo", async () => {
    await prisma.user.update({
      where: {
        email: adminEmail,
      },
      data: {
        status: "INACTIVE",
      },
    });

    const response = await request(app).post("/api/auth/login").send({
      email: adminEmail,
      password,
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("USER_INACTIVE");
  });

  it("protege rota autenticada sem cookie", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("aplica controle de acesso por perfil", async () => {
    const protectedApp = express();
    protectedApp.use(cookieParser());
    protectedApp.get("/admin", authenticate, authorizeRoles(["administrador"]), (_request, response) => {
      response.status(200).json({ ok: true });
    });
    protectedApp.use(errorMiddleware);

    const attendeeLogin = await request(app).post("/api/auth/login").send({
      email: attendeeEmail,
      password,
    });
    const attendeeCookies = normalizeSetCookieHeader(attendeeLogin.headers["set-cookie"]);

    const forbiddenResponse = await request(protectedApp).get("/admin").set("Cookie", attendeeCookies);

    expect(forbiddenResponse.status).toBe(403);
    expect(forbiddenResponse.body.error.code).toBe("FORBIDDEN");
  });
});
