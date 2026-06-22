export type RoleSummary = {
  id: string;
  name: string;
  slug: string;
  permissions: string[];
};

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  status: "ACTIVE" | "INACTIVE" | "LOCKED";
  roles: RoleSummary[];
  permissions: string[];
};

export type AuthSessionRecord = {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
};

export type AuthUserRecord = AuthenticatedUser & {
  passwordHash: string;
  deletedAt: Date | null;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
};

export type AuthResult = {
  user: AuthenticatedUser;
  tokens: AuthTokens;
};

export type AuthRepository = {
  findUserByEmail(email: string): Promise<AuthUserRecord | null>;
  findUserById(userId: string): Promise<AuthUserRecord | null>;
  updateLastLoginAt(userId: string, date: Date): Promise<void>;
  createSession(input: {
    id: string;
    userId: string;
    refreshTokenHash: string;
    expiresAt: Date;
  }): Promise<AuthSessionRecord>;
  findSessionById(sessionId: string): Promise<AuthSessionRecord | null>;
  revokeSession(sessionId: string, date: Date): Promise<void>;
};
