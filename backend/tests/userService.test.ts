import assert from "node:assert/strict";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import type {
  NewUserRecord,
  UserRecord,
  UserStore,
} from "../src/repository/userRepository.js";
import UserService, {
  DuplicateUserError,
} from "../src/services/userService.js";

const userInput = {
  name: "Nova Pessoa",
  email: "nova.pessoa@example.com",
  password: "SenhaSegura123!",
  mobile: "62999990000",
  address: {
    street: "Rua das Flores",
    number: "123",
    complement: "Casa",
    neighborhood: "Centro",
    zipCode: "75800000",
    stateCode: "GO",
    stateName: "Goiás",
    cityName: "Jataí",
  },
};

test("criação salva hash bcrypt e nunca retorna a senha", async () => {
  let storedUser: NewUserRecord | undefined;
  const createdUser: UserRecord = {
    id: "user-uuid",
    name: userInput.name,
    email: userInput.email,
    active: true,
    municipalities: [userInput.address.cityName],
  };
  const userStore: UserStore = {
    listar: async () => [createdUser],
    contar: async () => 1,
    criar: async (user) => {
      storedUser = user;
      return createdUser;
    },
  };

  const user = await new UserService(userStore).criar(userInput);

  assert.ok(storedUser);
  assert.notEqual(storedUser.passwordHash, userInput.password);
  assert.ok(await bcrypt.compare(userInput.password, storedUser.passwordHash));
  assert.equal(storedUser.mobile, userInput.mobile);
  assert.deepEqual(storedUser.address, userInput.address);
  assert.deepEqual(user, createdUser);
  assert.equal("password" in user, false);
});

test("e-mail já cadastrado retorna erro de duplicidade", async () => {
  const userStore: UserStore = {
    listar: async () => [],
    contar: async () => 0,
    criar: async () => null,
  };

  await assert.rejects(
    new UserService(userStore).criar(userInput),
    DuplicateUserError,
  );
});

test("bootstrap é bloqueado quando já existe usuário", async () => {
  const userStore: UserStore = {
    listar: async () => [],
    contar: async () => 1,
    criar: async () => {
      throw new Error("Não deve criar usuário no bootstrap.");
    },
  };

  await assert.rejects(
    new UserService(userStore).criarPrimeiroUsuario(userInput),
  );
});

test("cadastro exige endereço e valida UF brasileira", async () => {
  const { createUserSchema } = await import(
    "../src/schemas/createUserSchema.js"
  );
  const validInput = { ...userInput, address: { ...userInput.address } };

  assert.equal(createUserSchema.safeParse(validInput).success, true);
  assert.equal(
    createUserSchema.safeParse({ ...validInput, address: undefined }).success,
    false,
  );
  assert.equal(
    createUserSchema.safeParse({
      ...validInput,
      address: { ...validInput.address, stateCode: "Goiás" },
    }).success,
    false,
  );
  assert.equal(createUserSchema.safeParse({ ...validInput, mobile: "" }).success, false);
});

test("senha exige minúscula, maiúscula, número e símbolo", async () => {
  const { createUserSchema } = await import(
    "../src/schemas/createUserSchema.js"
  );
  const invalidPasswords = [
    "SENHASEGURA123!",
    "senhasegura123!",
    "SenhaSegura!!!",
    "SenhaSegura123",
  ];

  for (const password of invalidPasswords) {
    assert.equal(
      createUserSchema.safeParse({ ...userInput, password }).success,
      false,
      `Senha sem um requisito não deveria ser aceita: ${password}`,
    );
  }
});

test("cadastro exige celular e todos os campos do endereço", async () => {
  const { createUserSchema } = await import(
    "../src/schemas/createUserSchema.js"
  );
  const validInput = { ...userInput, address: { ...userInput.address } };

  for (const [field, value] of [
    ["mobile", ""],
    ["street", ""],
    ["number", ""],
    ["neighborhood", ""],
    ["zipCode", ""],
    ["cityName", ""],
  ] as const) {
    const input =
      field === "mobile"
        ? { ...validInput, mobile: value }
        : {
            ...validInput,
            address: { ...validInput.address, [field]: value },
          };

    assert.equal(
      createUserSchema.safeParse(input).success,
      false,
      `${field} não deveria aceitar valor vazio`,
    );
  }

  assert.equal(
    createUserSchema.parse({
      ...validInput,
      address: { ...validInput.address, complement: "" },
    }).address.complement,
    undefined,
  );
});
