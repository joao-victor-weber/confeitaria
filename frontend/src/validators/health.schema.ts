import { z } from "zod";

export const healthStatusSchema = z.object({
  status: z.literal("ok"),
  service: z.literal("amor-e-biscoito-api"),
  environment: z.enum(["development", "test", "production"]),
  uptimeSeconds: z.number().nonnegative(),
  timestamp: z.string().datetime(),
});

export const healthResponseSchema = z.object({
  data: healthStatusSchema,
  message: z.string(),
});

export type HealthStatus = z.infer<typeof healthStatusSchema>;
