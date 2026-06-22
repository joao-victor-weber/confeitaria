import type { RequestHandler } from "express";

import { inventoryService } from "../services/inventory.service";
import type {
  CreateInventoryAdjustmentInput,
  CreateInventoryEntryInput,
  CreateInventoryLossInput,
  InventoryListQuery,
  InventoryMovementQuery,
} from "../validators/inventory.validators";

export const listInventory: RequestHandler<unknown, unknown, unknown, InventoryListQuery> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await inventoryService.list(request.query),
      message: "Estoque listado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listInventoryAlerts: RequestHandler = async (_request, response, next) => {
  try {
    response.status(200).json({
      data: await inventoryService.listAlerts(),
      message: "Alertas de estoque listados com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listInventoryBatches: RequestHandler<unknown, unknown, unknown, InventoryListQuery> =
  async (request, response, next) => {
    try {
      response.status(200).json({
        data: await inventoryService.listBatches(request.query),
        message: "Lotes listados com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };

export const listInventoryMovements: RequestHandler<
  unknown,
  unknown,
  unknown,
  InventoryMovementQuery
> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await inventoryService.listMovements(request.query),
      message: "Movimentacoes listadas com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createInventoryEntry: RequestHandler<unknown, unknown, CreateInventoryEntryInput> =
  async (request, response, next) => {
    try {
      response.status(201).json({
        data: await inventoryService.createEntry(request.body, request.user!),
        message: "Entrada de estoque registrada com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };

export const createInventoryAdjustment: RequestHandler<
  unknown,
  unknown,
  CreateInventoryAdjustmentInput
> = async (request, response, next) => {
  try {
    response.status(201).json({
      data: await inventoryService.createAdjustment(request.body, request.user!),
      message: "Ajuste de estoque registrado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createInventoryLoss: RequestHandler<unknown, unknown, CreateInventoryLossInput> =
  async (request, response, next) => {
    try {
      response.status(201).json({
        data: await inventoryService.createLoss(request.body, request.user!),
        message: "Perda de estoque registrada com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };
