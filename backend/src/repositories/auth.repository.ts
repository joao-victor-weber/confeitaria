import { prisma } from "../database/prisma";
import type { AuthRepository, AuthSessionRecord, AuthUserRecord, RoleSummary } from "../types/auth";

type PrismaUserWithAuth = Awaited<ReturnType<typeof findPrismaUserByEmail>>;

function toRoleSummary(role: {
  id: string;
  name: string;
  slug: string;
  permissions: Array<{
    permission: {
      code: string;
    };
  }>;
}): RoleSummary {
  return {
    id: role.id,
    name: role.name,
    slug: role.slug,
    permissions: role.permissions.map((rolePermission) => rolePermission.permission.code),
  };
}

function toAuthUserRecord(user: NonNullable<PrismaUserWithAuth>): AuthUserRecord {
  const roles = user.roles.map((userRole) => toRoleSummary(userRole.role));
  const permissions = Array.from(new Set(roles.flatMap((role) => role.permissions))).sort();

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    passwordHash: user.passwordHash,
    status: user.status,
    deletedAt: user.deletedAt,
    roles,
    permissions,
  };
}

function toSessionRecord(session: {
  id: string;
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}): AuthSessionRecord {
  return {
    id: session.id,
    userId: session.userId,
    refreshTokenHash: session.refreshTokenHash,
    expiresAt: session.expiresAt,
    revokedAt: session.revokedAt,
  };
}

function findPrismaUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    include: {
      roles: {
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

function findPrismaUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: {
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export const prismaAuthRepository: AuthRepository = {
  async findUserByEmail(email) {
    const user = await findPrismaUserByEmail(email);
    return user ? toAuthUserRecord(user) : null;
  },

  async findUserById(userId) {
    const user = await findPrismaUserById(userId);
    return user ? toAuthUserRecord(user) : null;
  },

  async updateLastLoginAt(userId, date) {
    await prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: date },
    });
  },

  async createSession(input) {
    const session = await prisma.authSession.create({
      data: input,
    });

    return toSessionRecord(session);
  },

  async findSessionById(sessionId) {
    const session = await prisma.authSession.findUnique({
      where: { id: sessionId },
    });

    return session ? toSessionRecord(session) : null;
  },

  async revokeSession(sessionId, date) {
    await prisma.authSession.updateMany({
      where: {
        id: sessionId,
        revokedAt: null,
      },
      data: {
        revokedAt: date,
      },
    });
  },
};
