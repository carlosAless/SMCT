import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { LoginDto } from "../schemas/loginSchema.js";
import type { PessoaAuthRepository } from "../repository/pessoaRepository.js";

export interface LoginResponse {
  token: string;
  tokenType: "Bearer";
  expiresIn: "1h";
  user: {
    id: string;
    nome: string;
    email: string;
  };
}

export default class AuthService {
  private readonly pessoaRepository: PessoaAuthRepository;
  private readonly jwtSecret: string;

  constructor(pessoaRepository: PessoaAuthRepository, jwtSecret: string) {
    this.pessoaRepository = pessoaRepository;
    this.jwtSecret = jwtSecret;
  }

  async login(dados: LoginDto): Promise<LoginResponse | null> {
    const pessoa = await this.pessoaRepository.buscarPorEmail(dados.email);

    if (
      !pessoa ||
      !pessoa.active ||
      !(await bcrypt.compare(dados.password, pessoa.passwordHash))
    ) {
      return null;
    }

    const token = jwt.sign({ email: pessoa.email }, this.jwtSecret, {
      subject: String(pessoa.id),
      expiresIn: "1h",
    });

    return {
      token,
      tokenType: "Bearer",
      expiresIn: "1h",
      user: {
        id: pessoa.id,
        nome: pessoa.nome,
        email: pessoa.email,
      },
    };
  }
}
