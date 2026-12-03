import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { authLimiter } from "../../middleware/rate-limit";
import { validateBody } from "../../middleware/validate";
import * as controller from "./auth.controller";
import { loginSchema, registerSchema } from "./auth.validators";

export const authRouter = Router();

authRouter.post("/register", authLimiter, validateBody(registerSchema), controller.register);
authRouter.post("/login", authLimiter, validateBody(loginSchema), controller.login);
authRouter.post("/logout", controller.logout);
authRouter.get("/me", requireAuth, controller.me);