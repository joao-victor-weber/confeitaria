import type { RequestHandler } from "express";

import { AppError } from "../errors/app-error";

export const notFoundMiddleware: RequestHandler = (request, _response, next) => {
  next(
    new AppError({
      code: "NOT_FOUND",
      message: `Rota nao encontrada: ${request.method} ${request.originalUrl}`,
      statusCode: 404,
    }),
  );
};
