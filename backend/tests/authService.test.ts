import assert from "node:assert/strict";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import AuthService from "../src/services/authService.js";

const jwtSecret = "segredo-curto";

test("login correto retorna um JWT e os dados públicos do usuário", async () => {
  const password = await bcrypt.hash("SenhaTeste123!", 4);
  const authService = new AuthService(
    {
      buscarPorEmail: async () => ({
        id: "12",
        email: "motorista@example.com",
        nome: "Pessoa de Teste",
        active: true,
        passwordHash: password,
      }),
    },
    jwtSecret,
  );

  const session = await authService.login({
    email: "motorista@example.com",
    password: "SenhaTeste123!",
  });

  assert.ok(session);
  assert.equal(session.user.id, "12");
  assert.equal(session.user.email, "motorista@example.com");
  assert.equal(jwt.verify(session.token, jwtSecret).sub, "12");
  assert.equal(
    (jwt.verify(session.token, jwtSecret) as jwt.JwtPayload).name,
    "Pessoa de Teste",
  );
  assert.equal("password" in session.user, false);
});

test("senha incorreta não cria uma sessão", async () => {
  const password = await bcrypt.hash("SenhaTeste123!", 4);
  const authService = new AuthService(
    {
      buscarPorEmail: async () => ({
        id: "12",
        email: "motorista@example.com",
        nome: "Pessoa de Teste",
        active: true,
        passwordHash: password,
      }),
    },
    jwtSecret,
  );

  const session = await authService.login({
    email: "motorista@example.com",
    password: "senha-errada",
  });

  assert.equal(session, null);
});

test("senha em texto puro só é aceita quando habilitada explicitamente", async () => {
  const repository = {
    buscarPorEmail: async () => ({
      id: "12",
      email: "motorista@example.com",
      nome: "Pessoa de Teste",
      active: true,
      passwordHash: "hashed_pwd",
    }),
  };
  const login = {
    email: "motorista@example.com",
    password: "hashed_pwd",
  };

  const defaultService = new AuthService(repository, jwtSecret);
  const testService = new AuthService(repository, jwtSecret, true);

  assert.equal(await defaultService.login(login), null);
  assert.ok(await testService.login(login));
});

test("usuário inativo não consegue entrar", async () => {
  const authService = new AuthService(
    {
      buscarPorEmail: async () => ({
        id: "12",
        email: "motorista@example.com",
        nome: "Pessoa de Teste",
        active: false,
        passwordHash: "hash-nao-utilizado",
      }),
    },
    jwtSecret,
  );

  const session = await authService.login({
    email: "motorista@example.com",
    password: "SenhaTeste123!",
  });

  assert.equal(session, null);
});
