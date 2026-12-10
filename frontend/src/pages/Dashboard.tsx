import { useEffect, useState } from "react";
import type { SessionUser } from "../App";
import {
  initialProfiles,
  type AccessProfile,
  type SystemUser,
} from "../data/mockManagementData";
import UsersAndProfiles, { type UserSaveInput } from "./UsersAndProfiles";

interface DashboardProps {
  user: SessionUser;
  onLogout: () => Promise<void>;
}

type DashboardSection = "dashboard" | "users";

interface ApiUser {
  id: string;
  name: string;
  email: string;
  active: boolean;
  municipalities: string[];
}

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3030";

const metrics = [
  {
    label: "Motoristas ativos",
    value: "1.248",
    note: "+12 este mês",
    accent: "border-blue-600",
    noteColor: "text-emerald-700",
  },
  {
    label: "Alvarás válidos",
    value: "1.187",
    note: "95,1% do total",
    accent: "border-emerald-600",
    noteColor: "text-slate-500",
  },
  {
    label: "Vencendo em 30D",
    value: "61",
    note: "Atenção requerida",
    accent: "border-amber-500",
    noteColor: "text-slate-500",
  },
  {
    label: "Pendentes / suspensos",
    value: "23",
    note: "Ação necessária",
    accent: "border-red-600",
    noteColor: "text-slate-500",
  },
];

const alerts = [
  {
    name: "João Mendes",
    plate: "JXR-4521",
    status: "Vencido",
    date: "04/12/2026",
  },
  {
    name: "Ana Ferreira",
    plate: "BCT-1102",
    status: "Suspenso",
    date: "18/12/2026",
  },
  {
    name: "Pedro Lima",
    plate: "MNO-8877",
    status: "Pendente",
    date: "—",
  },
];

const platforms = [
  { name: "Jatahy Mobi", count: 312 },
  { name: "MR Drive", count: 187 },
  { name: "Urbano Norte", count: 241 },
  { name: "Sudoeste Mobi", count: 198 },
  { name: "62 Pop", count: 276 },
  { name: "Abelha Mobile", count: 163 },
];

function Dashboard({ user, onLogout }: DashboardProps) {
  const [section, setSection] = useState<DashboardSection>("dashboard");
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [profiles, setProfiles] = useState(initialProfiles);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    const loadUsers = async () => {
      try {
        const response = await fetch(`${apiUrl}/users`, {
          credentials: "include",
        });
        const result = (await response.json()) as {
          users?: ApiUser[];
          message?: string;
        };

        if (!response.ok) {
          throw new Error(result.message ?? "Não foi possível carregar usuários.");
        }
        if (!Array.isArray(result.users)) {
          throw new Error("Resposta inválida ao carregar usuários.");
        }

        if (isCurrent) {
          setUsers(
            result.users.map((account) => ({
              id: account.id,
              name: account.name,
              email: account.email,
              profileId: "",
              municipalities: account.municipalities,
              lastAccess: "—",
              status: account.active ? "Ativo" : "Suspenso",
            })),
          );
          setUsersError(null);
        }
      } catch (error) {
        if (isCurrent) {
          setUsersError(
            error instanceof TypeError
              ? "Não foi possível conectar ao servidor para carregar usuários."
              : error instanceof Error
                ? error.message
                : "Não foi possível carregar usuários.",
          );
        }
      } finally {
        if (isCurrent) {
          setUsersLoading(false);
        }
      }
    };

    void loadUsers();
    return () => {
      isCurrent = false;
    };
  }, []);

  const saveUser = async (savedUser: UserSaveInput) => {
    if (savedUser.id) {
      setUsers((currentUsers) =>
        currentUsers.map((existing) =>
          existing.id === savedUser.id
            ? {
                ...existing,
                name: savedUser.name,
                email: savedUser.email,
                profileId: savedUser.profileId,
                municipalities: savedUser.municipalities,
                status: savedUser.status,
              }
            : existing,
        ),
      );
      return;
    }

    if (!savedUser.password) {
      throw new Error("Informe a senha do usuário.");
    }
    if (!savedUser.address) {
      throw new Error("Informe o endereço do usuário.");
    }

    const response = await fetch(`${apiUrl}/users`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: savedUser.name,
        email: savedUser.email,
        password: savedUser.password,
        mobile: savedUser.mobile,
        address: savedUser.address,
      }),
    });
    const result = (await response.json()) as {
      user?: ApiUser;
      message?: string;
    };

    if (!response.ok) {
      throw new Error(result.message ?? "Não foi possível cadastrar usuário.");
    }
    if (!result.user) {
      throw new Error("Resposta inválida ao cadastrar usuário.");
    }

    const createdUser = result.user;
    setUsers((currentUsers) => [
      {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        profileId: savedUser.profileId,
        municipalities: savedUser.municipalities,
        lastAccess: "Nunca",
        status: createdUser.active ? "Ativo" : "Suspenso",
      },
      ...currentUsers,
    ]);
  };

  const saveProfile = (profile: AccessProfile) => {
    setProfiles((currentProfiles) => [...currentProfiles, profile]);
  };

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
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <aside className="border-b border-slate-200 bg-white text-slate-800 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="px-5 py-5">
          <p className="text-lg font-bold tracking-wide">SMCT</p>
        </div>

        <nav
          aria-label="Navegação principal"
          className="flex gap-2 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible"
        >
          <button
            type="button"
            onClick={() => setSection("dashboard")}
            aria-current={section === "dashboard" ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 px-3 py-2.5 text-left text-sm font-semibold transition ${
              section === "dashboard"
                ? "bg-slate-200 text-slate-900"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setSection("users")}
            aria-current={section === "users" ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 px-3 py-2.5 text-left text-sm font-semibold transition ${
              section === "users"
                ? "bg-slate-200 text-slate-900"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Usuários &amp; Perfis
          </button>
        </nav>

        <div className="hidden border-t border-slate-200 p-4 lg:mt-auto lg:block">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.nome}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <p className="mt-4 text-xs text-slate-500">Admin SMT</p>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-5 sm:px-6 lg:ml-64 lg:px-8 lg:py-7">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Início
              {section === "users" && (
                <>
                  <span className="px-1.5">›</span> Usuários &amp; Perfis
                </>
              )}
            </p>
            {section === "dashboard" && (
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Dashboard
              </h1>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block">
              <span className="block text-sm font-semibold text-slate-800">
                {user.nome}
              </span>
              <span className="block text-xs text-slate-500">Sessão ativa</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
            >
              {isLoggingOut ? "Saindo..." : "Sair"}
            </button>
          </div>
        </header>

        {logoutError && (
          <p
            className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            role="alert"
          >
            {logoutError}
          </p>
        )}

        {section === "dashboard" ? (
          <DashboardHome onManage={() => setSection("users")} />
        ) : (
          <UsersAndProfiles
            users={users}
            profiles={profiles}
            usersLoading={usersLoading}
            usersError={usersError}
            onSaveUser={saveUser}
            onSaveProfile={saveProfile}
          />
        )}
      </main>
    </div>
  );
}

function DashboardHome({ onManage }: { onManage: () => void }) {
  return (
    <div className="space-y-5">
      <section
        className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4"
      >
        {metrics.map((metric) => (
          <article
            key={metric.label}
            className={`border border-slate-200 border-l-4 ${metric.accent} bg-white px-5 py-4 shadow-sm`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {metric.label}
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              {metric.value}
            </p>
            <p className={`mt-1 text-xs font-medium ${metric.noteColor}`}>
              {metric.note}
            </p>
          </article>
        ))}
      </section>

      <div className="grid items-stretch gap-5 xl:grid-cols-2">
        <section className="flex h-full flex-col overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="flex min-h-14 items-center justify-between border-b border-slate-200 px-5 py-2">
            <h2 className="font-semibold text-slate-900">
              Alertas prioritários
            </h2>
          </div>
          <div className="flex-1 space-y-2 p-4">
            {alerts.map((alert) => (
              <article
                key={alert.plate}
                className="grid min-h-14 grid-cols-[1.2fr_0.9fr_0.8fr] items-center gap-3 bg-slate-50 px-3 py-2.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {alert.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Placa: {alert.plate}
                  </p>
                </div>
                <span
                  className="w-fit bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  {alert.status}
                </span>
                <span className="text-right text-sm font-semibold text-slate-700">
                  {alert.date}
                </span>
              </article>
            ))}
          </div>
        </section>

        <section className="flex h-full flex-col overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="flex min-h-14 items-center justify-between border-b border-slate-200 px-5 py-2">
            <h2 className="font-semibold text-slate-900">
              Plataformas ativas
            </h2>
            <button
              type="button"
              onClick={onManage}
              className="border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Gerenciar
            </button>
          </div>
          <ul className="flex-1 space-y-2 p-4">
            {platforms.map((platform) => (
              <li
                key={platform.name}
                className="flex items-center justify-between gap-3 bg-slate-50 px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {platform.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {platform.count} motoristas credenciados
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-sm font-medium text-slate-700">
                  Ativa
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default Dashboard;
