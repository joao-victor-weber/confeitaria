import { Prisma } from "@prisma/client";

import { prisma } from "../database/prisma";
import type { CreateCustomerInput, ListQuery, UpdateCustomerInput } from "../validators/catalog.validators";

function buildWhere(query: ListQuery): Prisma.CustomerWhereInput {
  return {
    deletedAt: null,
    status: query.status,
    OR: query.search
      ? [
          { name: { contains: query.search, mode: "insensitive" } },
          { phone: { contains: query.search, mode: "insensitive" } },
          { email: { contains: query.search, mode: "insensitive" } },
        ]
      : undefined,
  };
}

export const customersRepository = {
  list(query: ListQuery) {
    return prisma.customer.findMany({
      where: buildWhere(query),
      orderBy: { name: "asc" },
    });
  },

  findById(id: string) {
    return prisma.customer.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  },

  create(data: CreateCustomerInput) {
    return prisma.customer.create({
      data: {
        ...data,
        birthDate: data.birthDate ? new Date(`${data.birthDate}T00:00:00.000Z`) : undefined,
      },
    });
  },

  update(id: string, data: UpdateCustomerInput) {
    return prisma.customer.update({
      where: { id },
      data: {
        ...data,
        birthDate: data.birthDate ? new Date(`${data.birthDate}T00:00:00.000Z`) : undefined,
      },
    });
  },

  deactivate(id: string) {
    return prisma.customer.update({
      where: { id },
      data: {
        status: "INACTIVE",
        deletedAt: new Date(),
      },
    });
  },
};
