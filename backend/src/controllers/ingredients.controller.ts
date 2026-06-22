import type { RequestHandler } from "express";

import { ingredientsService } from "../services/ingredients.service";
import type {
  CreateIngredientInput,
  CreateIngredientUnitConversionInput,
  ListQuery,
  UpdateIngredientInput,
} from "../validators/catalog.validators";

export const listIngredients: RequestHandler<unknown, unknown, unknown, ListQuery> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ingredientsService.list(request.query),
      message: "Ingredientes listados com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createIngredient: RequestHandler<unknown, unknown, CreateIngredientInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await ingredientsService.create(request.body),
      message: "Ingrediente criado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const getIngredient: RequestHandler<{ id: string }> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await ingredientsService.getById(request.params.id),
      message: "Ingrediente encontrado.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateIngredient: RequestHandler<{ id: string }, unknown, UpdateIngredientInput> =
  async (request, response, next) => {
    try {
      response.status(200).json({
        data: await ingredientsService.update(request.params.id, request.body),
        message: "Ingrediente atualizado com sucesso.",
      });
    } catch (error) {
      next(error);
    }
  };

export const deactivateIngredient: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await ingredientsService.deactivate(request.params.id),
      message: "Ingrediente desativado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createIngredientConversion: RequestHandler<
  { id: string },
  unknown,
  CreateIngredientUnitConversionInput
> = async (request, response, next) => {
  try {
    response.status(201).json({
      data: await ingredientsService.createConversion(request.params.id, request.body),
      message: "Conversao do ingrediente salva com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
