import type { RequestHandler } from "express";

import { shoppingService } from "../services/shopping.service";
import type {
  CompleteShoppingTripInput,
  CreateShoppingListInput,
  CreateShoppingListItemInput,
  CreateShoppingTripInput,
  InventoryListQuery,
  UpdateShoppingListInput,
  UpdateShoppingListItemInput,
} from "../validators/inventory.validators";

export const listShoppingLists: RequestHandler<unknown, unknown, unknown, InventoryListQuery> =
  async (request, response, next) => {
    try {
      response.status(200).json({
        data: await shoppingService.listShoppingLists(request.query),
        message: "Listas de compras listadas com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };

export const createShoppingList: RequestHandler<unknown, unknown, CreateShoppingListInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await shoppingService.createShoppingList(request.body, request.user!),
      message: "Lista de compras criada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateShoppingList: RequestHandler<{ id: string }, unknown, UpdateShoppingListInput> =
  async (request, response, next) => {
    try {
      response.status(200).json({
        data: await shoppingService.updateShoppingList(request.params.id, request.body),
        message: "Lista de compras atualizada com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };

export const createShoppingListItem: RequestHandler<
  { id: string },
  unknown,
  CreateShoppingListItemInput
> = async (request, response, next) => {
  try {
    response.status(201).json({
      data: await shoppingService.createShoppingListItem(request.params.id, request.body),
      message: "Item de compra criado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateShoppingListItem: RequestHandler<
  { id: string },
  unknown,
  UpdateShoppingListItemInput
> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await shoppingService.updateShoppingListItem(request.params.id, request.body),
      message: "Item de compra atualizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listShoppingTrips: RequestHandler<unknown, unknown, unknown, InventoryListQuery> =
  async (request, response, next) => {
    try {
      response.status(200).json({
        data: await shoppingService.listShoppingTrips(request.query),
        message: "Idas ao mercado listadas com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };

export const createShoppingTrip: RequestHandler<unknown, unknown, CreateShoppingTripInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await shoppingService.createShoppingTrip(request.body, request.user!),
      message: "Ida ao mercado criada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const completeShoppingTrip: RequestHandler<
  { id: string },
  unknown,
  CompleteShoppingTripInput
> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await shoppingService.completeShoppingTrip(request.params.id, request.body, request.user!),
      message: "Compra registrada e estoque atualizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
