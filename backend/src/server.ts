import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import pool from "./config/database.js";
import PessoaRepository from "./repository/pessoaRepository.js";
import { authRoute } from "./routes/authRoutes.js";
import AuthController from "./controllers/authController.js";
import AuthService from "./services/authService.js";
const PORT = process.env.PORT || 3033;
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret?.trim()) {
  throw new Error("Defina JWT_SECRET no arquivo backend/.env.");
}

const allowedOrigins = (process.env.FRONTEND_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const authRepository = new PessoaRepository(pool);
const authService = new AuthService(authRepository, jwtSecret);
const authController = new AuthController(authService);

const app = express();

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/health", async (_request, response) => {
  await pool.query("SELECT 1");
  response.status(200).json({ status: "ok", database: "connected" });
});

app.use("/auth", authRoute(authController));
const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  console.error("Erro não tratado na API.", error);
  response.status(500).json({ message: "Erro interno do servidor." });
};

app.use(errorHandler);

await pool.query("SELECT 1");
console.log("Conexão com o PostgreSQL estabelecida.");

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
