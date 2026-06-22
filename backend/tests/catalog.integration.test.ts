import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { app } from "../src/app";
import { prisma } from "../src/database/prisma";
import { hashPassword } from "../src/services/password.service";

const adminEmail = "catalog.admin@test.local";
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
  await prisma.unitConversion.deleteMany();
  await prisma.measurementUnit.deleteMany();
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

async function seedAdminAndUnits(): Promise<void> {
  const permissions = await Promise.all(
    [
      "customers:manage",
      "customers:read",
      "products:read",
      "products:manage",
      "recipes:read",
      "recipes:manage",
      "ingredients:read",
      "ingredients:manage",
      "units:read",
      "units:manage",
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
      name: "Admin Catalogo",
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

  await prisma.measurementUnit.create({
    data: {
      code: "UNIT",
      name: "Unidade",
      symbol: "un",
      dimension: "COUNT",
      isBase: true,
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

describe("Catalog API", () => {
  beforeEach(async () => {
    await resetTables();
    await seedAdminAndUnits();
  });

  afterAll(async () => {
    await resetTables();
    await prisma.$disconnect();
  });

  it("executa fluxo de cadastros base sem pedidos ou reservas", async () => {
    const cookies = await loginAsAdmin();

    const customerResponse = await request(app)
      .post("/api/customers")
      .set("Cookie", cookies)
      .send({
        name: "Maria Cliente",
        phone: "(11) 99999-0000",
        email: "maria@example.com",
      });

    expect(customerResponse.status).toBe(201);
    expect(customerResponse.body.data.name).toBe("Maria Cliente");

    const ingredientResponse = await request(app)
      .post("/api/ingredients")
      .set("Cookie", cookies)
      .send({
        name: "Farinha",
        category: "Secos",
        defaultUnitCode: "G",
        minimumQuantity: 1000,
      });

    expect(ingredientResponse.status).toBe(201);
    const ingredientId = ingredientResponse.body.data.id as string;

    const conversionResponse = await request(app)
      .post("/api/units/convert")
      .set("Cookie", cookies)
      .send({
        quantity: 2.5,
        fromUnitCode: "KG",
        toUnitCode: "G",
      });

    expect(conversionResponse.status).toBe(200);
    expect(conversionResponse.body.data.convertedQuantity).toBe(2500);

    const recipeResponse = await request(app)
      .post("/api/recipes")
      .set("Cookie", cookies)
      .send({
        name: "Massa amanteigada",
        category: "Biscoitos",
        version: {
          yieldQuantity: 30,
          yieldUnitCode: "UNIT",
          preparationTimeMinutes: 40,
          ingredients: [
            {
              ingredientId,
              quantity: 500,
              unitCode: "G",
            },
          ],
        },
      });

    expect(recipeResponse.status).toBe(201);
    expect(recipeResponse.body.data.currentVersion.version).toBe(1);
    const recipeId = recipeResponse.body.data.id as string;

    const recipeVersionResponse = await request(app)
      .post(`/api/recipes/${recipeId}/versions`)
      .set("Cookie", cookies)
      .send({
        yieldQuantity: 36,
        yieldUnitCode: "UNIT",
        preparationTimeMinutes: 45,
        ingredients: [
          {
            ingredientId,
            quantity: 600,
            unitCode: "G",
          },
        ],
      });

    expect(recipeVersionResponse.status).toBe(201);
    expect(recipeVersionResponse.body.data.currentVersion.version).toBe(2);

    const productResponse = await request(app)
      .post("/api/products")
      .set("Cookie", cookies)
      .send({
        name: "Biscoito amanteigado",
        category: "Biscoitos",
        basePrice: 45,
        productionTimeMinutes: 60,
        recipes: [
          {
            recipeId,
            recipeRole: "MAIN",
            quantityFactor: 1,
          },
        ],
      });

    expect(productResponse.status).toBe(201);
    expect(productResponse.body.data.recipes[0].recipeName).toBe("Massa amanteigada");
  });
});
