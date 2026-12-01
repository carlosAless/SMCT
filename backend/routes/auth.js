import { Router } from "express";

const router = express.Router();

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "Strict",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

export const authRoutes = (authController, requireAuth) => {
  const router = Router();

  router.post("/login", authController.login);
  //router.post("/email/verify")
};
