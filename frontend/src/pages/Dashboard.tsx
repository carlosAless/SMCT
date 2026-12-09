import { useState } from "react";
import type { SessionUser } from "../App";

interface DashboardProps {
  user: SessionUser;
  onLogout: () => Promise<void>;
}

function Dashboard({ user, onLogout }: DashboardProps) {
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await onLogout();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Não foi possível encerrar a sessão.",
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-900">
              SMCT
            </p>
            <h1 className="mt-1 text-2xl font-bold">Painel inicial</h1>
          </div>
          <button
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "Saindo..." : "Sair"}
          </button>
        </header>

        <section
          className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
          aria-labelledby="welcome-title"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-emerald-500"
            />
            Sessão autenticada
          </span>
          <h2 id="welcome-title" className="mt-5 text-3xl font-bold">
            Olá, {user.nome}
          </h2>
          <p className="mt-2 text-slate-600">
            Você entrou no Sistema Municipal de Credenciamento de Trânsito.
          </p>

          <dl className="mt-8 grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-slate-500">E-mail</dt>
              <dd className="mt-1 font-semibold">{user.email}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-slate-500">
                Status da sessão
              </dt>
              <dd className="mt-1 font-semibold text-emerald-700">
                Conectado
              </dd>
            </div>
          </dl>

          {logoutError && (
            <p className="mt-6 text-sm text-red-700" role="alert">
              {logoutError}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

export default Dashboard;
