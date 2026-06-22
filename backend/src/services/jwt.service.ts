import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";

import { env } from "../config/env";
import { AppError } from "../errors/app-error";
import type { AuthenticatedUser } from "../types/auth";

const accessTokenPayloadSchema = z.object({
  sub: z.string().uuid(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
  iat: z.number().optional(),
  exp: z.number().optional(),
});

const refreshTokenPayloadSchema = z.object({
  sub: z.string().uuid(),
  sessionId: z.string().uuid(),
  iat: z.number().optional(),
  exp: z.number().optional(),
});

export type AccessTokenPayload = z.infer<typeof accessTokenPayloadSchema>;
export type RefreshTokenPayload = z.infer<typeof refreshTokenPayloadSchema>;

export function signAccessToken(user: AuthenticatedUser): string {
  const roles = user.roles.map((role) => role.slug);
  const options: SignOptions = {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };

  return jwt.sign(
    {
      roles,
      permissions: user.permissions,
    },
    env.JWT_SECRET,
    options,
  );
}

export function signRefreshToken(input: { userId: string; sessionId: string }): string {
  const options: SignOptions = {
    subject: input.userId,
    expiresIn: env.REFRESH_TOKEN_EXPIRES_IN as SignOptions["expiresIn"],
  };

  return jwt.sign(
    {
      sessionId: input.sessionId,
    },
    env.REFRESH_TOKEN_SECRET,
    options,
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    return accessTokenPayloadSchema.parse(jwt.verify(token, env.JWT_SECRET));
  } catch (_error) {
    throw new AppError({
      code: "UNAUTHENTICATED",
      message: "Autenticacao necessaria.",
      statusCode: 401,
    });
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    return refreshTokenPayloadSchema.parse(jwt.verify(token, env.REFRESH_TOKEN_SECRET));
  } catch (_error) {
    throw new AppError({
      code: "INVALID_REFRESH_TOKEN",
      message: "Sessao invalida.",
      statusCode: 401,
    });
  }
}
