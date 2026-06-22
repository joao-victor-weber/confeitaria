import type { Request, RequestHandler } from "express";

import { authCookieNames } from "../config/auth-cookies";
import { AppError } from "../errors/app-error";
import { authService } from "../services/auth.service";

function getAccessTokenFromRequest(request: Request): string | null {
  const cookieToken = request.cookies?.[authCookieNames.accessToken];

  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }

  const authorization = request.header("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice("Bearer ".length).trim();
}

export const authenticate: RequestHandler = async (request, _response, next) => {
  try {
    const accessToken = getAccessTokenFromRequest(request);

    if (!accessToken) {
      throw new AppError({
        code: "UNAUTHENTICATED",
        message: "Autenticacao necessaria.",
        statusCode: 401,
      });
    }

    request.user = await authService.getUserFromAccessToken(accessToken);
    next();
  } catch (error) {
    next(error);
  }
};

export function authorizeRoles(allowedRoleSlugs: string[]): RequestHandler {
  return (request, _response, next) => {
    const user = request.user;

    if (!user) {
      next(
        new AppError({
          code: "UNAUTHENTICATED",
          message: "Autenticacao necessaria.",
          statusCode: 401,
        }),
      );
      return;
    }

    const hasAllowedRole = user.roles.some((role) => allowedRoleSlugs.includes(role.slug));

    if (!hasAllowedRole) {
      next(
        new AppError({
          code: "FORBIDDEN",
          message: "Usuario sem permissao para esta acao.",
          statusCode: 403,
        }),
      );
      return;
    }

    next();
  };
}

export function authorizePermissions(requiredPermissions: string[]): RequestHandler {
  return (request, _response, next) => {
    const user = request.user;

    if (!user) {
      next(
        new AppError({
          code: "UNAUTHENTICATED",
          message: "Autenticacao necessaria.",
          statusCode: 401,
        }),
      );
      return;
    }

    const hasPermission = requiredPermissions.every((permission) =>
      user.permissions.includes(permission),
    );

    if (!hasPermission) {
      next(
        new AppError({
          code: "FORBIDDEN",
          message: "Usuario sem permissao para esta acao.",
          statusCode: 403,
        }),
      );
      return;
    }

    next();
  };
}
