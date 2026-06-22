import rateLimit from "express-rate-limit";
import { Router } from "express";

import { login, logout, me, refresh } from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validateBody } from "../middlewares/validate-request.middleware";
import { loginBodySchema } from "../validators/auth.validators";

export const authRoutes = Router();

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

authRoutes.post("/auth/login", loginRateLimit, validateBody(loginBodySchema), login);
authRoutes.post("/auth/refresh", refresh);
authRoutes.post("/auth/logout", logout);
authRoutes.get("/auth/me", authenticate, me);
