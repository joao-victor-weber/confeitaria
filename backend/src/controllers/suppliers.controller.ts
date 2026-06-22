import type { RequestHandler } from "express";

import { suppliersService } from "../services/suppliers.service";
import type {
  CreateSupplierInput,
  InventoryListQuery,
  UpdateSupplierInput,
} from "../validators/inventory.validators";

export const listSuppliers: RequestHandler<unknown, unknown, unknown, InventoryListQuery> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await suppliersService.list(request.query),
      message: "Fornecedores listados com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createSupplier: RequestHandler<unknown, unknown, CreateSupplierInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await suppliersService.create(request.body),
      message: "Fornecedor criado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const getSupplier: RequestHandler<{ id: string }> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await suppliersService.getById(request.params.id),
      message: "Fornecedor encontrado.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateSupplier: RequestHandler<{ id: string }, unknown, UpdateSupplierInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await suppliersService.update(request.params.id, request.body),
      message: "Fornecedor atualizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateSupplier: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await suppliersService.deactivate(request.params.id),
      message: "Fornecedor desativado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
