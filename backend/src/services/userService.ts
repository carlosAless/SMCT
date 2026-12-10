import bcrypt from "bcryptjs";
import type {
  NewUserRecord,
  UserRecord,
  UserStore,
} from "../repository/userRepository.js";
import type { CreateUserDto } from "../schemas/createUserSchema.js";

export class DuplicateUserError extends Error {
  constructor() {
    super("Já existe um usuário cadastrado com este e-mail.");
    this.name = "DuplicateUserError";
  }
}

export class BootstrapUnavailableError extends Error {
  constructor() {
    super("O bootstrap já não está disponível porque existe pelo menos um usuário.");
    this.name = "BootstrapUnavailableError";
  }
}

export default class UserService {
  private readonly userStore: UserStore;

  constructor(userStore: UserStore) {
    this.userStore = userStore;
  }

  async listar(): Promise<UserRecord[]> {
    return this.userStore.listar();
  }

  async criarPrimeiroUsuario(user: CreateUserDto): Promise<UserRecord> {
    if ((await this.userStore.contar()) !== 0) {
      throw new BootstrapUnavailableError();
    }

    return this.criar(user);
  }

  async criar(user: CreateUserDto): Promise<UserRecord> {
    const passwordHash = await bcrypt.hash(user.password, 12);
    const createdUser = await this.userStore.criar({
      name: user.name,
      email: user.email,
      passwordHash,
      mobile: user.mobile,
      address: user.address,
    } satisfies NewUserRecord);

    if (!createdUser) {
      throw new DuplicateUserError();
    }

    return createdUser;
  }
}
