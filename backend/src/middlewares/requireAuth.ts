import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import type { AuthToken } from "../types/auth.js";

export const createRequireAuth = (jwtSecret: string): RequestHandler => {
  return (req, res, next) => {
    const token: unknown = req.cookies?.smct_token;

    if (typeof token !== "string") {
      return res.status(401).json({ message: "Faça login para continuar." });
    }

    try {
      const payload = jwt.verify(token, jwtSecret);

      if (
        typeof payload === "string" ||
        typeof payload.sub !== "string" ||
        typeof payload.name !== "string" ||
        typeof payload.email !== "string"
      ) {
        return res.status(401).json({ message: "Sessão inválida." });
      }

      req.auth = {
        sub: payload.sub,
        name: payload.name,
        email: payload.email,
      } satisfies AuthToken;

      return next();
    } catch (error) {
      if (
        error instanceof jwt.JsonWebTokenError ||
        error instanceof jwt.NotBeforeError
      ) {
        return res
          .status(401)
          .json({ message: "Sua sessão expirou. Entre novamente." });
      }

      return next(error);
    }
  };
};
