import type { RequestHandler } from "express";

import { recipesService } from "../services/recipes.service";
import type {
  CreateRecipeInput,
  CreateRecipeVersionInput,
  ListQuery,
  UpdateRecipeInput,
} from "../validators/catalog.validators";

export const listRecipes: RequestHandler<unknown, unknown, unknown, ListQuery> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await recipesService.list(request.query),
      message: "Receitas listadas com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createRecipe: RequestHandler<unknown, unknown, CreateRecipeInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await recipesService.create(request.body, request.user?.id),
      message: "Receita criada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const getRecipe: RequestHandler<{ id: string }> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await recipesService.getById(request.params.id),
      message: "Receita encontrada.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateRecipe: RequestHandler<{ id: string }, unknown, UpdateRecipeInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await recipesService.update(request.params.id, request.body, request.user?.id),
      message: "Receita atualizada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const listRecipeVersions: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await recipesService.listVersions(request.params.id),
      message: "Versoes da receita listadas com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createRecipeVersion: RequestHandler<
  { id: string },
  unknown,
  CreateRecipeVersionInput
> = async (request, response, next) => {
  try {
    response.status(201).json({
      data: await recipesService.createVersion(request.params.id, request.body, request.user?.id),
      message: "Nova versao da receita criada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateRecipe: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await recipesService.deactivate(request.params.id),
      message: "Receita desativada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
