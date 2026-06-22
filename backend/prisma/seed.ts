import "dotenv/config";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

const saltRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS ?? "12", 10);

const permissions = [
  { code: "auth:read:self", description: "Consultar o proprio usuario autenticado" },
  { code: "users:manage", description: "Gerenciar usuarios, perfis e permissoes" },
  { code: "customers:read", description: "Consultar clientes" },
  { code: "customers:manage", description: "Gerenciar clientes" },
  { code: "products:read", description: "Consultar produtos" },
  { code: "products:manage", description: "Gerenciar produtos" },
  { code: "recipes:read", description: "Consultar receitas" },
  { code: "recipes:manage", description: "Gerenciar receitas" },
  { code: "ingredients:read", description: "Consultar ingredientes" },
  { code: "ingredients:manage", description: "Gerenciar ingredientes" },
  { code: "units:read", description: "Consultar unidades de medida" },
  { code: "units:manage", description: "Gerenciar unidades e conversoes" },
  { code: "inventory:read", description: "Consultar estoque" },
  { code: "inventory:manage", description: "Gerenciar estoque" },
  { code: "inventory:consume", description: "Registrar consumo e perdas de estoque" },
  { code: "suppliers:read", description: "Consultar fornecedores" },
  { code: "suppliers:manage", description: "Gerenciar fornecedores" },
  { code: "orders:read", description: "Consultar pedidos" },
  { code: "orders:manage", description: "Gerenciar pedidos" },
  { code: "orders:confirm", description: "Confirmar pedidos" },
  { code: "orders:production:manage", description: "Atualizar etapas de producao" },
  { code: "schedule:read", description: "Consultar agendas" },
  { code: "schedule:manage", description: "Gerenciar agendas" },
  { code: "shopping:read", description: "Consultar compras" },
  { code: "shopping:manage", description: "Gerenciar compras" },
  { code: "payments:manage", description: "Registrar e consultar pagamentos" },
  { code: "dashboard:read", description: "Consultar dashboard" },
  { code: "audit:read", description: "Consultar auditoria" },
  { code: "alerts:read", description: "Consultar alertas operacionais" },
] as const;

const roles = [
  {
    name: "Administrador",
    slug: "administrador",
    description: "Acesso total ao sistema",
    permissionCodes: permissions.map((permission) => permission.code),
  },
  {
    name: "Confeiteiro",
    slug: "confeiteiro",
    description: "Acesso operacional de producao",
    permissionCodes: [
      "auth:read:self",
      "customers:read",
      "products:read",
      "recipes:read",
      "ingredients:read",
      "units:read",
      "inventory:read",
      "inventory:consume",
      "suppliers:read",
      "orders:read",
      "orders:production:manage",
      "schedule:read",
      "dashboard:read",
      "alerts:read",
    ],
  },
  {
    name: "Atendente",
    slug: "atendente",
    description: "Acesso operacional de atendimento",
    permissionCodes: [
      "auth:read:self",
      "customers:read",
      "customers:manage",
      "products:read",
      "recipes:read",
      "ingredients:read",
      "units:read",
      "orders:read",
      "orders:manage",
      "schedule:read",
      "suppliers:read",
      "shopping:read",
      "payments:manage",
      "dashboard:read",
      "alerts:read",
    ],
  },
] as const;

const measurementUnits = [
  { code: "G", name: "Grama", symbol: "g", dimension: "MASS", isBase: true },
  { code: "KG", name: "Quilograma", symbol: "kg", dimension: "MASS", isBase: false },
  { code: "ML", name: "Mililitro", symbol: "ml", dimension: "VOLUME", isBase: true },
  { code: "L", name: "Litro", symbol: "l", dimension: "VOLUME", isBase: false },
  { code: "UNIT", name: "Unidade", symbol: "un", dimension: "COUNT", isBase: true },
  { code: "DOZEN", name: "Duzia", symbol: "dz", dimension: "COUNT", isBase: false },
  { code: "BOX", name: "Caixa", symbol: "cx", dimension: "PACKAGE", isBase: false },
  { code: "PACKAGE", name: "Pacote", symbol: "pct", dimension: "PACKAGE", isBase: false },
] as const;

const globalConversions = [
  { from: "KG", to: "G", factor: "1000" },
  { from: "G", to: "KG", factor: "0.001" },
  { from: "L", to: "ML", factor: "1000" },
  { from: "ML", to: "L", factor: "0.001" },
  { from: "DOZEN", to: "UNIT", factor: "12" },
  { from: "UNIT", to: "DOZEN", factor: "0.083333" },
] as const;

const productionCapacityDays = [
  { dayOfWeek: 0, availableMinutes: 0, isOpen: false },
  { dayOfWeek: 1, availableMinutes: 480, isOpen: true },
  { dayOfWeek: 2, availableMinutes: 480, isOpen: true },
  { dayOfWeek: 3, availableMinutes: 480, isOpen: true },
  { dayOfWeek: 4, availableMinutes: 480, isOpen: true },
  { dayOfWeek: 5, availableMinutes: 480, isOpen: true },
  { dayOfWeek: 6, availableMinutes: 480, isOpen: true },
] as const;

async function main(): Promise<void> {
  const createdPermissions = await Promise.all(
    permissions.map((permission) =>
      prisma.permission.upsert({
        where: { code: permission.code },
        update: { description: permission.description },
        create: permission,
      }),
    ),
  );

  const permissionByCode = new Map(
    createdPermissions.map((permission) => [permission.code, permission]),
  );

  for (const role of roles) {
    const createdRole = await prisma.role.upsert({
      where: { slug: role.slug },
      update: {
        name: role.name,
        description: role.description,
      },
      create: {
        name: role.name,
        slug: role.slug,
        description: role.description,
      },
    });

    await prisma.rolePermission.deleteMany({
      where: {
        roleId: createdRole.id,
      },
    });

    await prisma.rolePermission.createMany({
      data: role.permissionCodes.map((permissionCode) => {
        const permission = permissionByCode.get(permissionCode);

        if (!permission) {
          throw new Error(`Permissao nao encontrada no seed: ${permissionCode}`);
        }

        return {
          roleId: createdRole.id,
          permissionId: permission.id,
        };
      }),
      skipDuplicates: true,
    });
  }

  const createdUnits = await Promise.all(
    measurementUnits.map((unit) =>
      prisma.measurementUnit.upsert({
        where: { code: unit.code },
        update: {
          name: unit.name,
          symbol: unit.symbol,
          dimension: unit.dimension,
          isBase: unit.isBase,
        },
        create: unit,
      }),
    ),
  );

  const unitByCode = new Map(createdUnits.map((unit) => [unit.code, unit]));

  for (const conversion of globalConversions) {
    const fromUnit = unitByCode.get(conversion.from);
    const toUnit = unitByCode.get(conversion.to);

    if (!fromUnit || !toUnit) {
      throw new Error(
        `Unidade de conversao global nao encontrada: ${conversion.from} -> ${conversion.to}`,
      );
    }

    await prisma.unitConversion.upsert({
      where: {
        fromUnitId_toUnitId: {
          fromUnitId: fromUnit.id,
          toUnitId: toUnit.id,
        },
      },
      update: {
        factor: conversion.factor,
      },
      create: {
        fromUnitId: fromUnit.id,
        toUnitId: toUnit.id,
        factor: conversion.factor,
      },
    });
  }

  for (const capacityDay of productionCapacityDays) {
    await prisma.productionCapacityDay.upsert({
      where: { dayOfWeek: capacityDay.dayOfWeek },
      update: {
        availableMinutes: capacityDay.availableMinutes,
        isOpen: capacityDay.isOpen,
      },
      create: capacityDay,
    });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { slug: "administrador" },
  });

  const adminEmail = process.env.DEV_ADMIN_EMAIL ?? "admin@amorebiscoito.local";
  const adminPassword = process.env.DEV_ADMIN_PASSWORD ?? "change_me_admin_password";
  const passwordHash = await bcrypt.hash(adminPassword, saltRounds);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail.toLowerCase() },
    update: {
      name: process.env.DEV_ADMIN_NAME ?? "Administrador",
      passwordHash,
      status: "ACTIVE",
      deletedAt: null,
    },
    create: {
      name: process.env.DEV_ADMIN_NAME ?? "Administrador",
      email: adminEmail.toLowerCase(),
      passwordHash,
      status: "ACTIVE",
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: adminRole.id,
    },
  });

  console.info(`Seed de autenticacao executado. Admin de desenvolvimento: ${adminUser.email}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
