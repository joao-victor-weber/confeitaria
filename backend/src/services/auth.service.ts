import { randomUUID } from "crypto";

import { env } from "../config/env";
import { AppError } from "../errors/app-error";
import type { AuthRepository, AuthResult, AuthenticatedUser } from "../types/auth";
import { addDurationToDate } from "../utils/time";
import { prismaAuthRepository } from "../repositories/auth.repository";
import { hashPassword, verifyPassword } from "./password.service";
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from "./jwt.service";

const unauthorizedError = new AppError({
  code: "INVALID_CREDENTIALS",
  message: "E-mail ou senha invalidos.",
  statusCode: 401,
});

function ensureActiveUser(user: { status: string; deletedAt?: Date | null }): void {
  if (user.status !== "ACTIVE" || user.deletedAt) {
    throw new AppError({
      code: "USER_INACTIVE",
      message: "Usuario inativo.",
      statusCode: 401,
    });
  }
}

function toAuthenticatedUser(user: AuthenticatedUser): AuthenticatedUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    status: user.status,
    roles: user.roles,
    permissions: user.permissions,
  };
}

export class AuthService {
  public constructor(private readonly authRepository: AuthRepository) {}

  public async login(input: { email: string; password: string }, now = new Date()): Promise<AuthResult> {
    const user = await this.authRepository.findUserByEmail(input.email.toLowerCase());

    if (!user) {
      throw unauthorizedError;
    }

    ensureActiveUser(user);

    const passwordMatches = await verifyPassword(input.password, user.passwordHash);

    if (!passwordMatches) {
      throw unauthorizedError;
    }

    await this.authRepository.updateLastLoginAt(user.id, now);

    return this.createAuthResult(toAuthenticatedUser(user), now);
  }

  public async refresh(refreshToken: string, now = new Date()): Promise<AuthResult> {
    const payload = verifyRefreshToken(refreshToken);
    const session = await this.authRepository.findSessionById(payload.sessionId);

    if (!session || session.revokedAt || session.expiresAt <= now) {
      throw new AppError({
        code: "INVALID_REFRESH_TOKEN",
        message: "Sessao invalida.",
        statusCode: 401,
      });
    }

    const refreshTokenMatches = await verifyPassword(refreshToken, session.refreshTokenHash);

    if (!refreshTokenMatches) {
      throw new AppError({
        code: "INVALID_REFRESH_TOKEN",
        message: "Sessao invalida.",
        statusCode: 401,
      });
    }

    const user = await this.authRepository.findUserById(payload.sub);

    if (!user || user.id !== session.userId) {
      throw new AppError({
        code: "INVALID_REFRESH_TOKEN",
        message: "Sessao invalida.",
        statusCode: 401,
      });
    }

    ensureActiveUser(user);
    await this.authRepository.revokeSession(session.id, now);

    return this.createAuthResult(toAuthenticatedUser(user), now);
  }

  public async logout(refreshToken: string | undefined, now = new Date()): Promise<void> {
    if (!refreshToken) {
      return;
    }

    try {
      const payload = verifyRefreshToken(refreshToken);
      await this.authRepository.revokeSession(payload.sessionId, now);
    } catch (_error) {
      return;
    }
  }

  public async getUserFromAccessToken(accessToken: string): Promise<AuthenticatedUser> {
    const payload = verifyAccessToken(accessToken);
    const user = await this.authRepository.findUserById(payload.sub);

    if (!user) {
      throw new AppError({
        code: "UNAUTHENTICATED",
        message: "Autenticacao necessaria.",
        statusCode: 401,
      });
    }

    ensureActiveUser(user);

    return toAuthenticatedUser(user);
  }

  private async createAuthResult(user: AuthenticatedUser, now: Date): Promise<AuthResult> {
    const sessionId = randomUUID();
    const refreshTokenExpiresAt = addDurationToDate(env.REFRESH_TOKEN_EXPIRES_IN, now);
    const refreshToken = signRefreshToken({ userId: user.id, sessionId });
    const refreshTokenHash = await hashPassword(refreshToken);

    await this.authRepository.createSession({
      id: sessionId,
      userId: user.id,
      refreshTokenHash,
      expiresAt: refreshTokenExpiresAt,
    });

    return {
      user,
      tokens: {
        accessToken: signAccessToken(user),
        refreshToken,
        refreshTokenExpiresAt,
      },
    };
  }
}

export const authService = new AuthService(prismaAuthRepository);
