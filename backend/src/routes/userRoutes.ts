import { Router } from "express";
import type UserController from "../controllers/userController.js";
import { createRequireAuth } from "../middlewares/requireAuth.js";

export const userRoutes = (
  userController: UserController,
  jwtSecret: string,
): Router => {
  const route = Router();
  const requireAuth = createRequireAuth(jwtSecret);

  route.post("/bootstrap", userController.bootstrap);
  route.get("/", requireAuth, userController.listar);
  route.post("/", requireAuth, userController.criar);

  return route;
};
