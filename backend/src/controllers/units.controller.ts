import type { RequestHandler } from "express";

import { unitsService } from "../services/units.service";
import type { ConvertUnitInput, CreateUnitInput } from "../validators/catalog.validators";

export const listUnits: RequestHandler = async (_request, response, next) => {
  try {
    response.status(200).json({
      data: await unitsService.list(),
      message: "Unidades listadas com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const createUnit: RequestHandler<unknown, unknown, CreateUnitInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(201).json({
      data: await unitsService.create(request.body),
      message: "Unidade criada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const convertUnit: RequestHandler<unknown, unknown, ConvertUnitInput> = async (
  request,
  response,
  next,
) => {
  try {
    response.status(200).json({
      data: await unitsService.convert(request.body),
      message: "Conversao realizada com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};
