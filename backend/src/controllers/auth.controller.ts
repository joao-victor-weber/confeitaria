import type { RequestHandler } from "express";

import { authCookieNames, clearAuthCookies, setAuthCookies } from "../config/auth-cookies";
import { AppError } from "../errors/app-error";
import { authService } from "../services/auth.service";
import type { LoginBody } from "../validators/auth.validators";

export const login: RequestHandler<unknown, unknown, LoginBody> = async (request, response, next) => {
  try {
    const result = await authService.login(request.body);
    setAuthCookies(response, result.tokens);

    response.status(200).json({
      data: {
        user: result.user,
      },
      message: "Login realizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const refresh: RequestHandler = async (request, response, next) => {
  try {
    const refreshToken = request.cookies?.[authCookieNames.refreshToken];

    if (typeof refreshToken !== "string") {
      throw new AppError({
        code: "UNAUTHENTICATED",
        message: "Autenticacao necessaria.",
        statusCode: 401,
      });
    }

    const result = await authService.refresh(refreshToken);
    setAuthCookies(response, result.tokens);

    response.status(200).json({
      data: {
        user: result.user,
      },
      message: "Sessao renovada com sucesso.",
    });
  } catch (error) {
    clearAuthCookies(response);
    next(error);
  }
};

export const logout: RequestHandler = async (request, response, next) => {
  try {
    const refreshToken = request.cookies?.[authCookieNames.refreshToken];
    await authService.logout(typeof refreshToken === "string" ? refreshToken : undefined);
    clearAuthCookies(response);

    response.status(200).json({
      data: {},
      message: "Logout realizado com sucesso.",
    });
  } catch (error) {
    next(error);
  }
};

export const me: RequestHandler = (request, response, next) => {
  try {
    if (!request.user) {
      throw new AppError({
        code: "UNAUTHENTICATED",
        message: "Autenticacao necessaria.",
        statusCode: 401,
      });
    }

    response.status(200).json({
      data: {
        user: request.user,
      },
      message: "Usuario autenticado.",
    });
  } catch (error) {
    next(error);
  }
};
