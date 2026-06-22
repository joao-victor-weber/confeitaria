import { env } from "../config/env";

export type HealthStatus = {
  status: "ok";
  service: "amor-e-biscoito-api";
  environment: typeof env.NODE_ENV;
  uptimeSeconds: number;
  timestamp: string;
};

export function getHealthStatus(now: Date = new Date()): HealthStatus {
  return {
    status: "ok",
    service: "amor-e-biscoito-api",
    environment: env.NODE_ENV,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: now.toISOString(),
  };
}
