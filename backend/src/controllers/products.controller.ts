import type { RequestHandler } from "express";

import { productsService } from "../services/products.service";
import type { CreateProductInput, ListQuery, UpdateProductInput } from "../validators/catalog.validators";

export const listProducts: RequestHandler<unknown, unknown, unknown, ListQuery> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await productsService.list(request.query),
      message: "Produtos listados com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createProduct: RequestHandler<unknown, unknown, CreateProductInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await productsService.create(request.body),
      message: "Produto criado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const getProduct: RequestHandler<{ id: string }> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await productsService.getById(request.params.id),
      message: "Produto encontrado.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateProduct: RequestHandler<{ id: string }, unknown, UpdateProductInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await productsService.update(request.params.id, request.body),
      message: "Produto atualizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateProduct: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await productsService.deactivate(request.params.id),
      message: "Produto desativado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
