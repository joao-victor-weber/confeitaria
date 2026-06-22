import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://postgres:postgres@localhost:5432/confeitaria?schema=public"),
  JWT_SECRET: z.string().min(16).default("change_me_development_jwt_secret"),
  JWT_EXPIRES_IN: z.string().min(1).default("1h"),
  REFRESH_TOKEN_SECRET: z.string().min(16).default("change_me_development_refresh_secret"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().min(1).default("7d"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:5173"),
  DEV_ADMIN_NAME: z.string().min(1).default("Administrador"),
  DEV_ADMIN_EMAIL: z.string().email().default("admin@amorebiscoito.local"),
  DEV_ADMIN_PASSWORD: z.string().min(8).default("change_me_admin_password"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");

  throw new Error(`Variaveis de ambiente invalidas: ${issues}`);
}

export const env = parsedEnv.data;
export type AppEnvironment = typeof env;
