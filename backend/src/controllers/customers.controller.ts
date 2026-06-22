import type { RequestHandler } from "express";

import { customersService } from "../services/customers.service";
import type { CreateCustomerInput, ListQuery, UpdateCustomerInput } from "../validators/catalog.validators";

export const listCustomers: RequestHandler<unknown, unknown, unknown, ListQuery> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await customersService.list(request.query),
      message: "Clientes listados com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createCustomer: RequestHandler<unknown, unknown, CreateCustomerInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await customersService.create(request.body),
      message: "Cliente criado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const getCustomer: RequestHandler<{ id: string }> = async (request, response, next) => {
  try {
    response.status(200).json({
      data: await customersService.getById(request.params.id),
      message: "Cliente encontrado.",
    });
  } catch (error) {
    next(error);
  }
};

export const updateCustomer: RequestHandler<{ id: string }, unknown, UpdateCustomerInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await customersService.update(request.params.id, request.body),
      message: "Cliente atualizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const deactivateCustomer: RequestHandler<{ id: string }> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await customersService.deactivate(request.params.id),
      message: "Cliente desativado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
