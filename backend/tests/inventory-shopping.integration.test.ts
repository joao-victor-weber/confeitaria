import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { app } from "../src/app";
import { prisma } from "../src/database/prisma";
import { hashPassword } from "../src/services/password.service";

const adminEmail = "inventory.admin@test.local";
const password = "SenhaForte123";

function normalizeSetCookieHeader(setCookie: string[] | string | undefined): string[] {
  if (!setCookie) {
    return [];
  }

  return Array.isArray(setCookie) ? setCookie : [setCookie];
}

async function resetTables(): Promise<void> {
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
  await prisma.product.deleteMany();
  await prisma.recipeIngredient.deleteMany();
  await prisma.recipe.updateMany({
    data: { currentVersionId: null },
  });
  await prisma.recipeVersion.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.ingredientUnitConversion.deleteMany();
  await prisma.ingredient.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.unitConversion.deleteMany();
  await prisma.measurementUnit.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.authSession.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.productionCapacityDay.deleteMany();
}

async function seedAdminAndUnits(): Promise<void> {
  const permissions = await Promise.all(
    [
      "ingredients:read",
      "ingredients:manage",
      "units:read",
      "inventory:read",
      "inventory:manage",
      "inventory:consume",
      "suppliers:read",
      "suppliers:manage",
      "shopping:read",
      "shopping:manage",
    ].map((code) =>
      prisma.permission.create({
        data: {
          code,
          description: code,
        },
      }),
    ),
  );

  const role = await prisma.role.create({
    data: {
      name: "Administrador",
      slug: "administrador",
      description: "Acesso total",
    },
  });

  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({
      roleId: role.id,
      permissionId: permission.id,
    })),
  });

  const user = await prisma.user.create({
    data: {
      name: "Admin Estoque",
      email: adminEmail,
      passwordHash: await hashPassword(password),
      status: "ACTIVE",
    },
  });

  await prisma.userRole.create({
    data: {
      userId: user.id,
      roleId: role.id,
    },
  });

  const gram = await prisma.measurementUnit.create({
    data: {
      code: "G",
      name: "Grama",
      symbol: "g",
      dimension: "MASS",
      isBase: true,
    },
  });

  const kilogram = await prisma.measurementUnit.create({
    data: {
      code: "KG",
      name: "Quilograma",
      symbol: "kg",
      dimension: "MASS",
    },
  });

  await prisma.unitConversion.createMany({
    data: [
      {
        fromUnitId: kilogram.id,
        toUnitId: gram.id,
        factor: "1000",
      },
      {
        fromUnitId: gram.id,
        toUnitId: kilogram.id,
        factor: "0.001",
      },
    ],
  });
}

async function loginAsAdmin(): Promise<string[]> {
  const response = await request(app).post("/api/auth/login").send({
    email: adminEmail,
    password,
  });

  expect(response.status).toBe(200);
  return normalizeSetCookieHeader(response.headers["set-cookie"]);
}

async function createIngredient(cookies: string[], name = "Farinha"): Promise<string> {
  const response = await request(app)
    .post("/api/ingredients")
    .set("Cookie", cookies)
    .send({
      name,
      category: "Secos",
      defaultUnitCode: "G",
      minimumQuantity: 1200,
      idealQuantity: 2000,
    });

  expect(response.status).toBe(201);
  return response.body.data.id as string;
}

describe("Inventory and shopping API", () => {
  beforeEach(async () => {
    await resetTables();
    await seedAdminAndUnits();
  });

  afterAll(async () => {
    await resetTables();
    await prisma.$disconnect();
  });

  it("registra entrada, ajuste, perda e alerta sem permitir disponivel negativo", async () => {
    const cookies = await loginAsAdmin();

    const supplierResponse = await request(app)
      .post("/api/suppliers")
      .set("Cookie", cookies)
      .send({
        name: "Mercado Central",
        email: "compras@example.com",
      });

    expect(supplierResponse.status).toBe(201);
    const supplierId = supplierResponse.body.data.id as string;
    const ingredientId = await createIngredient(cookies);

    const entryResponse = await request(app)
      .post("/api/inventory/entries")
      .set("Cookie", cookies)
      .send({
        ingredientId,
        quantity: 1,
        unitCode: "KG",
        supplierId,
        expiresAt: "2026-06-28",
        lotNumber: "FAR-001",
      });

    expect(entryResponse.status).toBe(201);
    expect(entryResponse.body.data.inventoryItem.physicalQuantity).toBe(1000);
    expect(entryResponse.body.data.batch.currentQuantity).toBe(1000);

    const adjustmentResponse = await request(app)
      .post("/api/inventory/adjustments")
      .set("Cookie", cookies)
      .send({
        ingredientId,
        newPhysicalQuantity: 900,
        unitCode: "G",
        reason: "Conferencia manual",
      });

    expect(adjustmentResponse.status).toBe(201);
    expect(adjustmentResponse.body.data.inventoryItem.physicalQuantity).toBe(900);

    const lossResponse = await request(app)
      .post("/api/inventory/losses")
      .set("Cookie", cookies)
      .send({
        ingredientId,
        quantity: 200,
        unitCode: "G",
        reason: "Embalagem danificada",
      });

    expect(lossResponse.status).toBe(201);
    expect(lossResponse.body.data.inventoryItem.availableQuantity).toBe(700);

    const invalidLossResponse = await request(app)
      .post("/api/inventory/losses")
      .set("Cookie", cookies)
      .send({
        ingredientId,
        quantity: 1000,
        unitCode: "G",
        reason: "Tentativa invalida",
      });

    expect(invalidLossResponse.status).toBe(409);
    expect(invalidLossResponse.body.error.code).toBe("NEGATIVE_AVAILABLE_STOCK");

    const alertsResponse = await request(app).get("/api/inventory/alerts").set("Cookie", cookies);

    expect(alertsResponse.status).toBe(200);
    expect(alertsResponse.body.data.some((alert: { type: string }) => alert.type === "LOW_STOCK")).toBe(
      true,
    );
  });

  it("bloqueia ajuste abaixo da quantidade reservada", async () => {
    const cookies = await loginAsAdmin();
    const ingredientId = await createIngredient(cookies, "Acucar");

    const entryResponse = await request(app)
      .post("/api/inventory/entries")
      .set("Cookie", cookies)
      .send({
        ingredientId,
        quantity: 1000,
        unitCode: "G",
      });

    expect(entryResponse.status).toBe(201);

    await prisma.ingredient.update({
      where: { id: ingredientId },
      data: {
        reservedQuantity: "800",
      },
    });

    const adjustmentResponse = await request(app)
      .post("/api/inventory/adjustments")
      .set("Cookie", cookies)
      .send({
        ingredientId,
        newPhysicalQuantity: 700,
        unitCode: "G",
        reason: "Conferencia com reserva existente",
      });

    expect(adjustmentResponse.status).toBe(409);
    expect(adjustmentResponse.body.error.code).toBe("NEGATIVE_AVAILABLE_STOCK");
  });

  it("registra compra parcial e atualiza estoque e lista de compras", async () => {
    const cookies = await loginAsAdmin();
    const ingredientId = await createIngredient(cookies, "Chocolate");

    const listResponse = await request(app)
      .post("/api/shopping-lists")
      .set("Cookie", cookies)
      .send({
        plannedDate: "2026-06-24",
        notes: "Reposicao semanal",
      });

    expect(listResponse.status).toBe(201);
    const shoppingListId = listResponse.body.data.id as string;

    const itemResponse = await request(app)
      .post(`/api/shopping-lists/${shoppingListId}/items`)
      .set("Cookie", cookies)
      .send({
        ingredientId,
        quantity: 2,
        unitCode: "KG",
        notes: "Item manual",
      });

    expect(itemResponse.status).toBe(201);

    const tripResponse = await request(app)
      .post("/api/shopping-trips")
      .set("Cookie", cookies)
      .send({
        shoppingListId,
        scheduledAt: "2026-06-24T12:00:00.000Z",
      });

    expect(tripResponse.status).toBe(201);
    const shoppingTripId = tripResponse.body.data.id as string;
    const tripItemId = tripResponse.body.data.items[0].id as string;

    const completeResponse = await request(app)
      .post(`/api/shopping-trips/${shoppingTripId}/complete`)
      .set("Cookie", cookies)
      .send({
        completedAt: "2026-06-24T15:00:00.000Z",
        items: [
          {
            tripItemId,
            purchasedQuantity: 1.5,
            unitPrice: 18.9,
            lotNumber: "CHO-001",
          },
        ],
      });

    expect(completeResponse.status).toBe(200);
    expect(completeResponse.body.data.status).toBe("COMPLETED");
    expect(completeResponse.body.data.items[0].purchasedQuantity).toBe(1.5);

    const listsResponse = await request(app).get("/api/shopping-lists").set("Cookie", cookies);

    expect(listsResponse.status).toBe(200);
    expect(listsResponse.body.data[0].status).toBe("PARTIALLY_PURCHASED");
    expect(listsResponse.body.data[0].items[0].purchasedQuantity).toBe(1.5);
    expect(listsResponse.body.data[0].items[0].remainingQuantity).toBe(0.5);

    const inventoryResponse = await request(app).get("/api/inventory").set("Cookie", cookies);

    expect(inventoryResponse.status).toBe(200);
    expect(inventoryResponse.body.data[0].physicalQuantity).toBe(1500);
    expect(inventoryResponse.body.data[0].availableQuantity).toBe(1500);
  });

  it("serializa perdas concorrentes e nunca deixa estoque disponivel negativo", async () => {
    const cookies = await loginAsAdmin();
    const ingredientId = await createIngredient(cookies, "Manteiga");

    const entryResponse = await request(app)
      .post("/api/inventory/entries")
      .set("Cookie", cookies)
      .send({
        ingredientId,
        quantity: 1000,
        unitCode: "G",
      });

    expect(entryResponse.status).toBe(201);

    const responses = await Promise.all([
      request(app).post("/api/inventory/losses").set("Cookie", cookies).send({
        ingredientId,
        quantity: 800,
        unitCode: "G",
        reason: "Perda concorrente A",
      }),
      request(app).post("/api/inventory/losses").set("Cookie", cookies).send({
        ingredientId,
        quantity: 800,
        unitCode: "G",
        reason: "Perda concorrente B",
      }),
    ]);

    const successCount = responses.filter((response) => response.status === 201).length;
    expect(successCount).toBe(1);

    const inventoryResponse = await request(app).get("/api/inventory").set("Cookie", cookies);

    expect(inventoryResponse.status).toBe(200);
    expect(inventoryResponse.body.data[0].availableQuantity).toBeGreaterThanOrEqual(0);
    expect(inventoryResponse.body.data[0].availableQuantity).toBe(200);
  });
});
