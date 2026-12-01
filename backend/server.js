import express from "express";
import dotenv from "dotenv";

dotenv.config();

const PORT = process.env.PORT || 3033;

const app = express();

const allowedOrigins = process.env.FRONTEND_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(express());
app.use(cookieParser());

app.use("/auth", authRoutes(authController, authenticate));

app.listen(PORT, () => {
  console.log("servidor rodando na porta", PORT);
});
