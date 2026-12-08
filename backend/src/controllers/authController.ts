import type { RequestHandler } from "express";
import type AuthService from "../services/authService.js";
import { loginSchema } from "../schemas/loginSchema.js";

export default class AuthController {
  private readonly authService: AuthService;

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

    response.status(200).json(resposta);
  };
}
