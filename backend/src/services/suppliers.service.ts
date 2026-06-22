import { AppError } from "../errors/app-error";
import { suppliersRepository } from "../repositories/suppliers.repository";
import type {
  CreateSupplierInput,
  InventoryListQuery,
  UpdateSupplierInput,
} from "../validators/inventory.validators";

function mapSupplier(supplier: Awaited<ReturnType<typeof suppliersRepository.findById>>) {
  if (!supplier) {
    return null;
  }

  return {
    id: supplier.id,
    name: supplier.name,
    phone: supplier.phone,
    email: supplier.email,
    notes: supplier.notes,
    status: supplier.status,
    preferredIngredientsCount: supplier._count.preferredIngredients,
    batchesCount: supplier._count.inventoryBatches,
    shoppingItemsCount: supplier._count.shoppingListItems,
    createdAt: supplier.createdAt.toISOString(),
    updatedAt: supplier.updatedAt.toISOString(),
  };
}

async function getRequiredSupplier(id: string) {
  const supplier = await suppliersRepository.findById(id);

  if (!supplier) {
    throw new AppError({
      code: "SUPPLIER_NOT_FOUND",
      message: "Fornecedor nao encontrado.",
      statusCode: 404,
    });
  }

  return supplier;
}

export const suppliersService = {
  async list(query: InventoryListQuery) {
    const suppliers = await suppliersRepository.list(query);
    return suppliers.map((supplier) => mapSupplier(supplier)).filter(Boolean);
  },

  async getById(id: string) {
    return mapSupplier(await getRequiredSupplier(id));
  },

  async create(input: CreateSupplierInput) {
    return mapSupplier(await suppliersRepository.create(input));
  },

  async update(id: string, input: UpdateSupplierInput) {
    await getRequiredSupplier(id);
    return mapSupplier(await suppliersRepository.update(id, input));
  },

  async deactivate(id: string) {
    await getRequiredSupplier(id);
    return mapSupplier(await suppliersRepository.deactivate(id));
  },

  getRequiredSupplier,
};
