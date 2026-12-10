import type { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";
import { createUserSchema } from "../schemas/createUserSchema.js";
import UserService, {
  BootstrapUnavailableError,
  DuplicateUserError,
} from "../services/userService.js";

export default class UserController {
  private readonly userService: UserService;
  private readonly bootstrapSecret: string;

  constructor(userService: UserService, bootstrapSecret: string) {
    this.userService = userService;
    this.bootstrapSecret = bootstrapSecret;
  }

  listar: RequestHandler = async (_request, response) => {
    const users = await this.userService.listar();
    response.status(200).json({ users });
  };

  criar: RequestHandler = async (request, response) => {
    const result = createUserSchema.safeParse(request.body);

    if (!result.success) {
      response.status(400).json({
        message: "Dados inválidos.",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }

    try {
      const user = await this.userService.criar(result.data);
      response.status(201).json({ user });
    } catch (error) {
      if (error instanceof DuplicateUserError) {
        response.status(409).json({ message: error.message });
        return;
      }

      throw error;
    }
  };

  bootstrap: RequestHandler = async (request, response) => {
    const providedSecret = request.header("x-bootstrap-secret");
    const provided = Buffer.from(providedSecret ?? "");
    const expected = Buffer.from(this.bootstrapSecret);
    const secretsMatch =
      provided.length === expected.length &&
      timingSafeEqual(provided, expected);

    if (!secretsMatch) {
      response.status(403).json({ message: "Chave de bootstrap inválida." });
      return;
    }

    const result = createUserSchema.safeParse(request.body);
    if (!result.success) {
      response.status(400).json({
        message: "Dados inválidos.",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }

    try {
      const user = await this.userService.criarPrimeiroUsuario(result.data);
      response.status(201).json({ user });
    } catch (error) {
      if (error instanceof BootstrapUnavailableError) {
        response.status(409).json({ message: error.message });
        return;
      }
      if (error instanceof DuplicateUserError) {
        response.status(409).json({ message: error.message });
        return;
      }
      throw error;
    }
  };
}
