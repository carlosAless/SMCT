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
  private readonly allowPlaintextPasswords: boolean;

  constructor(
    pessoaRepository: PessoaAuthRepository,
    jwtSecret: string,
    allowPlaintextPasswords = false,
  ) {
    this.pessoaRepository = pessoaRepository;
    this.jwtSecret = jwtSecret;
    this.allowPlaintextPasswords = allowPlaintextPasswords;
  }

  private async passwordMatches(
    password: string,
    storedPassword: string,
  ): Promise<boolean> {
    const isBcryptHash = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(
      storedPassword,
    );

    if (isBcryptHash) {
      return bcrypt.compare(password, storedPassword);
    }

    return this.allowPlaintextPasswords && password === storedPassword;
  }

  async login(dados: LoginDto): Promise<LoginResponse | null> {
    const pessoa = await this.pessoaRepository.buscarPorEmail(dados.email);

    if (
      !pessoa ||
      !pessoa.active ||
      !(await this.passwordMatches(dados.password, pessoa.passwordHash))
    ) {
      return null;
    }

    const token = jwt.sign(
      { name: pessoa.nome, email: pessoa.email },
      this.jwtSecret,
      {
        subject: String(pessoa.id),
        expiresIn: "1h",
      },
    );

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
