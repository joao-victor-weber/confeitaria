import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

import { env } from "../config/env";
import { AppError } from "../errors/app-error";

type ErrorResponse = {
  error: {
    code: string;
    message: string;
    details?: unknown;
    stack?: string;
  };
};

export const errorMiddleware: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Dados invalidos.",
        details: error.issues,
      },
    } satisfies ErrorResponse);
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    } satisfies ErrorResponse);
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const isConflict = error.code === "P2002" || error.code === "P2034";
    const statusCode = isConflict ? 409 : 400;
    const code =
      error.code === "P2002"
        ? "UNIQUE_CONSTRAINT_ERROR"
        : error.code === "P2034"
          ? "TRANSACTION_CONFLICT"
          : "DATABASE_ERROR";
    const message =
      error.code === "P2002"
        ? "Registro duplicado."
        : error.code === "P2034"
          ? "Conflito de concorrencia. Tente novamente."
          : "Erro de banco de dados.";

    response.status(statusCode).json({
      error: {
        code,
        message,
        details: error.meta,
      },
    } satisfies ErrorResponse);
    return;
  }

  const fallbackResponse: ErrorResponse = {
    error: {
      code: "INTERNAL_ERROR",
      message: "Erro interno.",
    },
  };

  if (env.NODE_ENV !== "production" && error instanceof Error) {
    fallbackResponse.error.stack = error.stack;
  }

  response.status(500).json(fallbackResponse);
};
