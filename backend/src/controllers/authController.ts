import type { RequestHandler } from "express";
import type AuthService from "../services/authService.js";
import { loginSchema } from "../schemas/loginSchema.js";

export default class AuthController {
  private readonly authService: AuthService;
  private readonly cookieOptions = {
    httpOnly: true,
    sameSite:
      process.env.NODE_ENV === "production"
        ? ("none" as const)
        : ("lax" as const),
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };

  constructor(authService: AuthService) {
    this.authService = authService;
  }

  login: RequestHandler = async (request, response) => {
    const resultado = loginSchema.safeParse(request.body);

    if (!resultado.success) {
      response.status(400).json({
        message: "Dados inválidos.",
        errors: resultado.error.flatten().fieldErrors,
      });
      return;
    }

    const resposta = await this.authService.login(resultado.data);

    if (!resposta) {
      response.status(401).json({ message: "E-mail ou senha inválidos." });
      return;
    }

    response.cookie("smct_token", resposta.token, {
      ...this.cookieOptions,
      maxAge: 60 * 60 * 1000,
    });
    response.status(200).json({ user: resposta.user });
  };

  me: RequestHandler = (request, response) => {
    if (!request.auth) {
      response.status(401).json({ message: "Faça login para continuar." });
      return;
    }

    response.status(200).json({
      user: {
        id: request.auth.sub,
        nome: request.auth.name,
        email: request.auth.email,
      },
    });
  };

  logout: RequestHandler = (_request, response) => {
    response.clearCookie("smct_token", this.cookieOptions);
    response.status(204).end();
  };
}
