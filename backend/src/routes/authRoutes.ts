import { Router } from "express";
import type AuthController from "../controllers/authController.js";
import { createRequireAuth } from "../middlewares/requireAuth.js";

export const authRoute = (
  authController: AuthController,
  jwtSecret: string,
): Router => {
  const route = Router();
  route.post("/login", authController.login);
  route.get("/me", createRequireAuth(jwtSecret), authController.me);
  route.post("/logout", authController.logout);
  return route;
};
