import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { app } from "../src/app";
import { prisma } from "../src/database/prisma";
import { hashPassword } from "../src/services/password.service";

const adminEmail = "orders.admin@test.local";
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

async function seedAdminUnitsAndCapacity(): Promise<void> {
  const permissions = await Promise.all(
    [
      "orders:read",
      "orders:manage",
      "orders:confirm",
      "orders:production:manage",
      "customers:read",
      "products:read",
      "recipes:read",
      "ingredients:read",
      "units:read",
      "inventory:read",
      "inventory:manage",
      "inventory:consume",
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
      name: "Admin Pedidos",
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

  await prisma.measurementUnit.create({
    data: {
      code: "G",
      name: "Grama",
      symbol: "g",
      dimension: "MASS",
      isBase: true,
    },
  });
  await prisma.measurementUnit.create({
    data: {
      code: "UNIT",
      name: "Unidade",
      symbol: "un",
      dimension: "COUNT",
      isBase: true,
    },
  });

  await prisma.productionCapacityDay.createMany({
    data: [
      { dayOfWeek: 0, availableMinutes: 0, isOpen: false },
      { dayOfWeek: 1, availableMinutes: 480, isOpen: true },
      { dayOfWeek: 2, availableMinutes: 480, isOpen: true },
      { dayOfWeek: 3, availableMinutes: 480, isOpen: true },
      { dayOfWeek: 4, availableMinutes: 480, isOpen: true },
      { dayOfWeek: 5, availableMinutes: 480, isOpen: true },
      { dayOfWeek: 6, availableMinutes: 480, isOpen: true },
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

async function createProductScenario(input: {
  physicalQuantity: number;
  recipeQuantity?: number;
  yieldQuantity?: number;
  productionTimeMinutes?: number;
}) {
  const gram = await prisma.measurementUnit.findUniqueOrThrow({ where: { code: "G" } });
  const unit = await prisma.measurementUnit.findUniqueOrThrow({ where: { code: "UNIT" } });
  const ingredient = await prisma.ingredient.create({
    data: {
      name: `Farinha ${input.physicalQuantity}`,
      defaultUnitId: gram.id,
      physicalQuantity: String(input.physicalQuantity),
      reservedQuantity: "0",
      minimumQuantity: "0",
      idealQuantity: "1000",
      status: "ACTIVE",
    },
  });
  const recipe = await prisma.recipe.create({
    data: {
      name: `Receita ${input.physicalQuantity}`,
      category: "Biscoitos",
    },
  });
  const recipeVersion = await prisma.recipeVersion.create({
    data: {
      recipeId: recipe.id,
      version: 1,
      yieldQuantity: String(input.yieldQuantity ?? 1),
      yieldUnitId: unit.id,
      preparationTimeMinutes: input.productionTimeMinutes ?? 60,
    },
  });

  await prisma.recipeIngredient.create({
    data: {
      recipeVersionId: recipeVersion.id,
      ingredientId: ingredient.id,
      quantity: String(input.recipeQuantity ?? 600),
      unitId: gram.id,
    },
  });
  await prisma.recipe.update({
    where: { id: recipe.id },
    data: { currentVersionId: recipeVersion.id },
  });

  const product = await prisma.product.create({
    data: {
      name: `Biscoito ${input.physicalQuantity}`,
      category: "Biscoitos",
      basePrice: "30",
      productionTimeMinutes: input.productionTimeMinutes ?? 60,
      status: "ACTIVE",
    },
  });

  await prisma.productRecipe.create({
    data: {
      productId: product.id,
      recipeId: recipe.id,
      quantityFactor: "1",
      recipeRole: "MAIN",
    },
  });

  return {
    ingredientId: ingredient.id,
    productId: product.id,
  };
}

async function createOrder(cookies: string[], productId: string) {
  const response = await request(app)
    .post("/api/orders")
    .set("Cookie", cookies)
    .send({
      requestedDeliveryAt: "2026-07-10T12:00:00.000Z",
      items: [
        {
          productId,
          quantity: 1,
        },
      ],
    });

  expect(response.status).toBe(201);
  return response.body.data as { id: string };
}

describe("Orders API", () => {
  beforeEach(async () => {
    await resetTables();
    await seedAdminUnitsAndCapacity();
  });

  afterAll(async () => {
    await resetTables();
    await prisma.$disconnect();
  });

  it("simula disponibilidade sem persistir pedido, reserva, agenda ou lista de compras", async () => {
    const cookies = await loginAsAdmin();
    const { productId } = await createProductScenario({ physicalQuantity: 1000 });

    const beforeCounts = {
      orders: await prisma.order.count(),
      reservations: await prisma.inventoryReservation.count(),
      schedules: await prisma.productionSchedule.count(),
      shoppingItems: await prisma.shoppingListItem.count(),
    };

    const response = await request(app)
      .post("/api/orders/availability")
      .set("Cookie", cookies)
      .send({
        requestedDeliveryAt: "2026-07-10T12:00:00.000Z",
        items: [
          {
            productId,
            quantity: 1,
          },
        ],
      });

    expect(response.status).toBe(200);
    expect(response.body.data.ingredients[0].requiredQuantity).toBe(600);
    expect(response.body.data.ingredients[0].missingQuantity).toBe(0);

    expect(await prisma.order.count()).toBe(beforeCounts.orders);
    expect(await prisma.inventoryReservation.count()).toBe(beforeCounts.reservations);
    expect(await prisma.productionSchedule.count()).toBe(beforeCounts.schedules);
    expect(await prisma.shoppingListItem.count()).toBe(beforeCounts.shoppingItems);
  });

  it("considera o rendimento da receita no calculo de ingredientes", async () => {
    const cookies = await loginAsAdmin();
    const { productId } = await createProductScenario({
      physicalQuantity: 2000,
      recipeQuantity: 600,
      yieldQuantity: 10,
    });

    const response = await request(app)
      .post("/api/orders/availability")
      .set("Cookie", cookies)
      .send({
        items: [
          {
            productId,
            quantity: 25,
          },
        ],
      });

    expect(response.status).toBe(200);
    expect(response.body.data.ingredients[0].requiredQuantity).toBe(1500);
    expect(response.body.data.ingredients[0].missingQuantity).toBe(0);
  });

  it("confirma pedido em transacao, reserva ingredientes e capacidade", async () => {
    const cookies = await loginAsAdmin();
    const { ingredientId, productId } = await createProductScenario({ physicalQuantity: 1000 });
    const order = await createOrder(cookies, productId);

    const response = await request(app)
      .post(`/api/orders/${order.id}/confirm`)
      .set("Cookie", cookies)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("CONFIRMED");
    expect(response.body.data.deliveryDateStatus).toBe("CONFIRMED");
    expect(response.body.data.reservations[0].reservedQuantity).toBe(600);
    expect(response.body.data.productionSchedules.length).toBeGreaterThan(0);

    const ingredient = await prisma.ingredient.findUniqueOrThrow({
      where: { id: ingredientId },
    });

    expect(ingredient.reservedQuantity.toNumber()).toBe(600);
  });

  it("cria reserva parcial, falta e item automatico de compra para pedido condicionado", async () => {
    const cookies = await loginAsAdmin();
    const { ingredientId, productId } = await createProductScenario({ physicalQuantity: 100 });

    await prisma.shoppingTrip.create({
      data: {
        scheduledAt: new Date("2026-07-02T12:00:00.000Z"),
        status: "PLANNED",
      },
    });

    const order = await createOrder(cookies, productId);
    const response = await request(app)
      .post(`/api/orders/${order.id}/confirm`)
      .set("Cookie", cookies)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.deliveryDateStatus).toBe("CONDITIONED_TO_PURCHASE");
    expect(response.body.data.reservations[0]).toMatchObject({
      reservedQuantity: 100,
      missingQuantity: 500,
      status: "PARTIAL",
    });

    const ingredient = await prisma.ingredient.findUniqueOrThrow({
      where: { id: ingredientId },
    });
    const shoppingItems = await prisma.shoppingListItem.findMany({
      include: { orderLinks: true },
    });

    expect(ingredient.reservedQuantity.toNumber()).toBe(100);
    expect(shoppingItems).toHaveLength(1);
    expect(shoppingItems[0]?.quantity.toNumber()).toBe(500);
    expect(shoppingItems[0]?.isManual).toBe(false);
    expect(shoppingItems[0]?.orderLinks[0]?.orderId).toBe(order.id);
  });

  it("cancela pedido confirmado e libera reservas, capacidade e compras automaticas", async () => {
    const cookies = await loginAsAdmin();
    const { ingredientId, productId } = await createProductScenario({ physicalQuantity: 1000 });
    const order = await createOrder(cookies, productId);

    const confirmResponse = await request(app)
      .post(`/api/orders/${order.id}/confirm`)
      .set("Cookie", cookies)
      .send({});

    expect(confirmResponse.status).toBe(200);

    const cancelResponse = await request(app)
      .post(`/api/orders/${order.id}/cancel`)
      .set("Cookie", cookies)
      .send({
        reason: "Cliente desistiu",
      });

    expect(cancelResponse.status).toBe(200);
    expect(cancelResponse.body.data.status).toBe("CANCELLED");
    expect(cancelResponse.body.data.reservations[0].status).toBe("RELEASED");
    expect(cancelResponse.body.data.productionSchedules[0].status).toBe("RELEASED");

    const ingredient = await prisma.ingredient.findUniqueOrThrow({
      where: { id: ingredientId },
    });

    expect(ingredient.reservedQuantity.toNumber()).toBe(0);
  });

  it("consome reservas e registra movimento ao iniciar producao", async () => {
    const cookies = await loginAsAdmin();
    const { ingredientId, productId } = await createProductScenario({ physicalQuantity: 1000 });
    const gram = await prisma.measurementUnit.findUniqueOrThrow({ where: { code: "G" } });

    await prisma.inventoryBatch.create({
      data: {
        ingredientId,
        initialQuantity: "1000",
        currentQuantity: "1000",
        unitId: gram.id,
      },
    });

    const order = await createOrder(cookies, productId);
    const confirmResponse = await request(app)
      .post(`/api/orders/${order.id}/confirm`)
      .set("Cookie", cookies)
      .send({});

    expect(confirmResponse.status).toBe(200);

    const awaitingResponse = await request(app)
      .post(`/api/orders/${order.id}/status`)
      .set("Cookie", cookies)
      .send({
        status: "AWAITING_PRODUCTION",
        reason: "Ingredientes separados.",
      });

    expect(awaitingResponse.status).toBe(200);

    const productionResponse = await request(app)
      .post(`/api/orders/${order.id}/status`)
      .set("Cookie", cookies)
      .send({
        status: "IN_PRODUCTION",
        reason: "Producao iniciada.",
      });

    expect(productionResponse.status).toBe(200);
    expect(productionResponse.body.data.status).toBe("IN_PRODUCTION");
    expect(productionResponse.body.data.reservations[0].status).toBe("CONSUMED");

    const ingredient = await prisma.ingredient.findUniqueOrThrow({
      where: { id: ingredientId },
    });
    const movement = await prisma.inventoryMovement.findFirstOrThrow({
      where: {
        orderId: order.id,
        type: "CONSUMPTION",
      },
    });

    expect(ingredient.physicalQuantity.toNumber()).toBe(400);
    expect(ingredient.reservedQuantity.toNumber()).toBe(0);
    expect(movement.quantity.toNumber()).toBe(600);
    expect(movement.previousReservedQuantity.toNumber()).toBe(600);
    expect(movement.newReservedQuantity.toNumber()).toBe(0);
  });

  it("bloqueia inicio de producao quando ainda ha ingredientes faltantes", async () => {
    const cookies = await loginAsAdmin();
    const { productId } = await createProductScenario({ physicalQuantity: 100 });

    await prisma.shoppingTrip.create({
      data: {
        scheduledAt: new Date("2026-07-02T12:00:00.000Z"),
        status: "PLANNED",
      },
    });

    const order = await createOrder(cookies, productId);
    const confirmResponse = await request(app)
      .post(`/api/orders/${order.id}/confirm`)
      .set("Cookie", cookies)
      .send({});

    expect(confirmResponse.status).toBe(200);

    const response = await request(app)
      .post(`/api/orders/${order.id}/status`)
      .set("Cookie", cookies)
      .send({
        status: "AWAITING_PRODUCTION",
        reason: "Tentativa antes da compra.",
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("ORDER_HAS_MISSING_RESERVATIONS");
  });

  it("reprocessa automaticamente reservas pendentes apos compra parcial", async () => {
    const cookies = await loginAsAdmin();
    const { ingredientId, productId } = await createProductScenario({ physicalQuantity: 100 });

    await prisma.shoppingTrip.create({
      data: {
        scheduledAt: new Date("2026-07-02T12:00:00.000Z"),
        status: "PLANNED",
      },
    });

    const order = await createOrder(cookies, productId);
    const confirmResponse = await request(app)
      .post(`/api/orders/${order.id}/confirm`)
      .set("Cookie", cookies)
      .send({});

    expect(confirmResponse.status).toBe(200);

    const shoppingListsResponse = await request(app).get("/api/shopping-lists").set("Cookie", cookies);
    const shoppingListId = shoppingListsResponse.body.data[0].id as string;
    const tripResponse = await request(app)
      .post("/api/shopping-trips")
      .set("Cookie", cookies)
      .send({
        shoppingListId,
        scheduledAt: "2026-07-02T12:00:00.000Z",
      });

    expect(tripResponse.status).toBe(201);

    const completeResponse = await request(app)
      .post(`/api/shopping-trips/${tripResponse.body.data.id}/complete`)
      .set("Cookie", cookies)
      .send({
        completedAt: "2026-07-02T15:00:00.000Z",
        items: [
          {
            tripItemId: tripResponse.body.data.items[0].id,
            purchasedQuantity: 500,
            lotNumber: "AUTO-001",
          },
        ],
      });

    expect(completeResponse.status).toBe(200);

    const orderResponse = await request(app).get(`/api/orders/${order.id}`).set("Cookie", cookies);
    const ingredient = await prisma.ingredient.findUniqueOrThrow({
      where: { id: ingredientId },
    });

    expect(orderResponse.status).toBe(200);
    expect(orderResponse.body.data.reservations[0]).toMatchObject({
      reservedQuantity: 600,
      missingQuantity: 0,
      status: "RESERVED",
    });
    expect(ingredient.reservedQuantity.toNumber()).toBe(600);
  });

  it("impede dupla reserva em confirmacoes simultaneas", async () => {
    const cookies = await loginAsAdmin();
    const { ingredientId, productId } = await createProductScenario({ physicalQuantity: 600 });
    const firstOrder = await createOrder(cookies, productId);
    const secondOrder = await createOrder(cookies, productId);

    const responses = await Promise.all([
      request(app).post(`/api/orders/${firstOrder.id}/confirm`).set("Cookie", cookies).send({}),
      request(app).post(`/api/orders/${secondOrder.id}/confirm`).set("Cookie", cookies).send({}),
    ]);

    const successCount = responses.filter((response) => response.status === 200).length;
    const conflictCount = responses.filter((response) => response.status === 409).length;

    expect(successCount).toBe(1);
    expect(conflictCount).toBe(1);

    const ingredient = await prisma.ingredient.findUniqueOrThrow({
      where: { id: ingredientId },
    });

    expect(ingredient.reservedQuantity.toNumber()).toBe(600);
  });
});
