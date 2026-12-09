import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { SessionUser } from "../App";
import { loginSchema, type LoginInput } from "../schemas/loginSchema";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3030";

interface LoginProps {
  onLogin: (user: SessionUser) => void;
}

function Login({ onLogin }: LoginProps) {
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onSubmit",
  });

  const onSubmit = async (data: LoginInput) => {
    setFeedback(null);

    try {
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        setFeedback({
          type: "error",
          message:
            response.status === 400 || response.status === 401
              ? "E-mail ou senha inválidos."
              : "Não foi possível entrar. Tente novamente.",
        });
        return;
      }

      const session = (await response.json()) as { user: SessionUser };
      onLogin(session.user);
    } catch (error) {
      if (!(error instanceof TypeError)) {
        throw error;
      }

      setFeedback({
        type: "error",
        message:
          "Não foi possível conectar ao servidor. Verifique se a API está em execução.",
      });
    }
  };

  return (
    <main className="flex items-center justify-center h-[100vh]">
      <section className="bg-white p-[2rem]" aria-labelledby="login-title">
        <p className="eyebrow">
          Sistema Municipal de Credenciamento de Trânsito
        </p>
        <h1 id="login-title">Acesse sua conta</h1>

        <form
          className="gap-[1rem] flex flex-col"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {(errors.email || errors.password) && (
            <p className="text-red-500 text-sm mt-2">Erro ao fazer login</p>
          )}{" "}
          <div className="flex flex-col">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              className="p-[1rem] border border-gray-300"
              type="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email")}
            />
            {errors.email && (
              <p id="email-error" className="text-red-500 text-sm">
                {errors.email.message}
              </p>
            )}
          </div>
          <div className="flex flex-col">
            <label htmlFor="password">Senha</label>
            <input
              className="p-[1rem] border border-gray-300"
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Digite sua senha"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...register("password")}
            />
            {errors.password && (
              <p id="password-error" className="text-red-500 text-sm">
                {errors.password.message}
              </p>
            )}
          </div>
          {feedback && (
            <p
              className={
                feedback.type === "error"
                  ? "text-red-500 text-sm"
                  : "text-green-700 text-sm"
              }
              role="status"
            >
              {feedback.message}
            </p>
          )}
          <button
            className="cursor-pointer text-white p-[1rem] w-full bg-[#12284C]"
            type="submit"
            disabled={isSubmitting}
          >
            Entrar
          </button>
        </form>

        <p className="login-footer">Acesso restrito a usuários autorizados.</p>
      </section>
    </main>
  );
}

export default Login;
