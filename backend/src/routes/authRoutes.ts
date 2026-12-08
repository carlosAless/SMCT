import { Router } from "express";
import type AuthController from "../controllers/authController.js";

export const authRoute = (authController: AuthController): Router => {
  const route = Router();
  route.post("/login", authController.login);
  return route;
};
