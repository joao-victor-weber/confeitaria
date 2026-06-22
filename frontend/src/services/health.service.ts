import { api } from "./api";
import { healthResponseSchema, type HealthStatus } from "../validators/health.schema";

export async function getHealthStatus(): Promise<HealthStatus> {
  const response = await api.get<unknown>("/health");
  const parsedResponse = healthResponseSchema.parse(response.data);

  return parsedResponse.data;
}
