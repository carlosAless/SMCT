import { useMemo, useState, type FormEvent } from "react";
import {
  type AccessProfile,
  type SystemUser,
  type UserStatus,
} from "../data/mockManagementData";

interface UsersAndProfilesProps {
  users: SystemUser[];
  profiles: AccessProfile[];
  onSaveUser: (
    user: Omit<SystemUser, "id" | "lastAccess"> & { id?: string },
  ) => void;
  onSaveProfile: (profile: AccessProfile) => void;
}

interface UserForm {
  name: string;
  email: string;
  profileId: string;
  municipalities: string;
  status: UserStatus;
  password: string;
}

interface ProfileForm {
  name: string;
  description: string;
}

const emptyUserForm: UserForm = {
  name: "",
  email: "",
  profileId: "",
  municipalities: "",
  status: "Ativo",
  password: "",
};

function UsersAndProfiles({
  users,
  profiles,
  onSaveUser,
  onSaveProfile,
}: UsersAndProfilesProps) {
  const [activeTab, setActiveTab] = useState<"users" | "profiles">("users");
  const [search, setSearch] = useState("");
  const [profileFilter, setProfileFilter] = useState("all");
  const [userForm, setUserForm] = useState<UserForm>(emptyUserForm);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileForm>({
    name: "",
    description: "",
  });
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [feedback, setFeedback] = useState("");

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        !query ||
        user.name.toLocaleLowerCase().includes(query) ||
        user.email.toLocaleLowerCase().includes(query);
      const matchesProfile =
        profileFilter === "all" || user.profileId === profileFilter;
      return matchesSearch && matchesProfile;
    });
  }, [profileFilter, search, users]);

  const openNewUser = () => {
    setEditingUserId(null);
    setUserForm({
      ...emptyUserForm,
      profileId: profiles[0]?.id ?? "",
    });
    setFeedback("");
    setIsUserModalOpen(true);
  };

  const openEditUser = (user: SystemUser) => {
    setEditingUserId(user.id);
    setUserForm({
      name: user.name,
      email: user.email,
      profileId: user.profileId,
      municipalities: user.municipalities.join(", "),
      status: user.status,
      password: "",
    });
    setFeedback("");
    setIsUserModalOpen(true);
  };

  const saveUser = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveUser({
      id: editingUserId ?? undefined,
      name: userForm.name.trim(),
      email: userForm.email.trim(),
      profileId: userForm.profileId,
      municipalities: userForm.municipalities
        .split(",")
        .map((municipality) => municipality.trim())
        .filter(Boolean),
      status: userForm.status,
    });
    setIsUserModalOpen(false);
    setFeedback(
      editingUserId
        ? "Usuário atualizado nesta demonstração."
        : "Usuário cadastrado nesta demonstração.",
    );
  };

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSaveProfile({
      id: `profile-${Date.now()}`,
      name: profileForm.name.trim(),
      description: profileForm.description.trim(),
      permissions: ["Permissões configuráveis nesta demonstração"],
    });
    setProfileForm({ name: "", description: "" });
    setIsProfileModalOpen(false);
    setFeedback("Perfil adicionado nesta demonstração.");
  };

  const profileName = (profileId: string) =>
    profiles.find((profile) => profile.id === profileId)?.name ??
    "Perfil removido";

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            Usuários &amp; Perfis de Acesso
          </h2>
        </div>
        <button
          type="button"
          onClick={() =>
            activeTab === "users"
              ? openNewUser()
              : setIsProfileModalOpen(true)
          }
          className="bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-900"
        >
          + {activeTab === "users" ? "Novo Usuário" : "Novo Perfil"}
        </button>
      </div>

      <div className="border-b border-slate-200">
        <div className="flex gap-6" role="tablist" aria-label="Seções">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "users"}
            onClick={() => setActiveTab("users")}
            className={`border-b-2 px-1 pb-3 text-sm font-semibold ${
              activeTab === "users"
                ? "border-blue-800 text-blue-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Usuários
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profiles"}
            onClick={() => setActiveTab("profiles")}
            className={`border-b-2 px-1 pb-3 text-sm font-semibold ${
              activeTab === "profiles"
                ? "border-blue-800 text-blue-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Perfis de Acesso
          </button>
        </div>
      </div>

      {feedback && (
        <p
          className="border border-slate-300 bg-slate-100 px-4 py-3 text-sm text-slate-700"
          role="status"
        >
          {feedback} Os dados são fictícios e ficam somente nesta tela.
        </p>
      )}

      {activeTab === "users" ? (
        <>
          <section className="overflow-hidden border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="font-semibold text-slate-900">Perfis disponíveis</h3>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
              {profiles.map((profile) => {
                return (
                  <article
                    key={profile.id}
                    className="border border-slate-200 bg-slate-50 p-4"
                  >
                    <h4 className="text-sm font-bold text-slate-900">
                      {profile.name}
                    </h4>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      {profile.description}
                    </p>
                  </article>
                );
              })}
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="min-h-20 border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-500 transition hover:border-blue-500 hover:text-blue-800"
              >
                + Novo Perfil
              </button>
            </div>
          </section>

          <section className="overflow-hidden border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900">Usuários cadastrados</h3>
              <div className="flex flex-wrap gap-2">
                <label className="sr-only" htmlFor="user-search">
                  Buscar usuários
                </label>
                <input
                  id="user-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar nome ou e-mail"
                  className="w-56 border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
                <label className="sr-only" htmlFor="profile-filter">
                  Filtrar por perfil
                </label>
                <select
                  id="profile-filter"
                  value={profileFilter}
                  onChange={(event) => setProfileFilter(event.target.value)}
                  className="border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700"
                >
                  <option value="all">Todos os perfis</option>
                  {profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Nome / E-mail</th>
                    <th className="px-5 py-3 font-semibold">Perfil</th>
                    <th className="px-5 py-3 font-semibold">Município(s)</th>
                    <th className="px-5 py-3 font-semibold">Último acesso</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleUsers.map((user) => {
                    return (
                      <tr key={user.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {user.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {user.email}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-sm font-medium text-slate-700">
                            {profileName(user.profileId)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {user.municipalities.join(", ") || "—"}
                        </td>
                        <td className="px-5 py-4 text-slate-600">
                          {user.lastAccess}
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-sm font-medium text-slate-700">
                            {user.status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => openEditUser(user)}
                            className="border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Editar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleUsers.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        Nenhum usuário corresponde à busca.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="font-semibold text-slate-900">
              Perfis e permissões
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Permissões demonstrativas atribuídas a cada perfil.
            </p>
          </div>
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {profiles.map((profile) => {
              return (
                <article
                  key={profile.id}
                  className="border border-slate-200 bg-slate-50 p-5 shadow-sm"
                >
                  <h4 className="font-bold text-slate-900">{profile.name}</h4>
                  <p className="mt-2 min-h-10 text-sm text-slate-600">
                    {profile.description}
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-white/70 pt-4 text-sm text-slate-700">
                    {profile.permissions.map((permission) => (
                      <li key={permission} className="flex gap-2">
                        <span
                          aria-hidden="true"
                          className="font-bold text-slate-500"
                        >
                          ✓
                        </span>
                        {permission}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              className="min-h-40 border-2 border-dashed border-slate-300 font-semibold text-slate-500 transition hover:border-blue-500 hover:text-blue-800"
            >
              + Criar perfil de acesso
            </button>
          </div>
        </section>
      )}

      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-modal-title"
            className="my-auto w-full max-w-xl border border-slate-300 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-200 p-6">
              <div>
                <h3 id="user-modal-title" className="text-xl font-bold">
                  {editingUserId ? "Editar usuário" : "Cadastrar usuário"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Preencha os dados de acesso demonstrativos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                aria-label="Fechar formulário"
                className="px-2 py-1 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <form onSubmit={saveUser} className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Nome completo
                  <input
                    required
                    autoFocus
                    value={userForm.name}
                    onChange={(event) =>
                      setUserForm({ ...userForm, name: event.target.value })
                    }
                    className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    placeholder="Ex.: Maria Oliveira"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  E-mail
                  <input
                    required
                    type="email"
                    value={userForm.email}
                    onChange={(event) =>
                      setUserForm({ ...userForm, email: event.target.value })
                    }
                    className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    placeholder="nome@exemplo.gov.br"
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Perfil de acesso
                  <select
                    required
                    value={userForm.profileId}
                    onChange={(event) =>
                      setUserForm({
                        ...userForm,
                        profileId: event.target.value,
                      })
                    }
                    className="w-full border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                  >
                    {profiles.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Municípios
                  <input
                    value={userForm.municipalities}
                    onChange={(event) =>
                      setUserForm({
                        ...userForm,
                        municipalities: event.target.value,
                      })
                    }
                    className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                    placeholder="Jataí, Rio Verde"
                  />
                </label>
              </div>
              {editingUserId ? (
                <label className="space-y-1.5 text-sm font-medium">
                  Status
                  <select
                    value={userForm.status}
                    onChange={(event) =>
                      setUserForm({
                        ...userForm,
                        status: event.target.value as UserStatus,
                      })
                    }
                    className="w-full border border-slate-300 bg-white px-3 py-2.5 font-normal"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Suspenso">Suspenso</option>
                  </select>
                </label>
              ) : (
                <label className="space-y-1.5 text-sm font-medium">
                  Senha temporária (demonstração)
                  <input
                    required
                    minLength={6}
                    type="password"
                    value={userForm.password}
                    onChange={(event) =>
                      setUserForm({ ...userForm, password: event.target.value })
                    }
                    className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                    placeholder="Mínimo de 6 caracteres"
                  />
                  <span className="block text-xs font-normal text-slate-500">
                    A senha não é armazenada nem enviada; este cadastro é apenas visual.
                  </span>
                </label>
              )}
              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
                >
                  {editingUserId ? "Salvar alterações" : "Cadastrar usuário"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-modal-title"
            className="w-full max-w-lg border border-slate-300 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-200 p-6">
              <div>
                <h3 id="profile-modal-title" className="text-xl font-bold">
                  Novo perfil de acesso
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Crie um perfil demonstrativo para a lista.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                aria-label="Fechar formulário"
                className="px-2 py-1 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>
            <form onSubmit={saveProfile} className="space-y-4 p-6">
              <label className="block space-y-1.5 text-sm font-medium">
                Nome do perfil
                <input
                  required
                  autoFocus
                  value={profileForm.name}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, name: event.target.value })
                  }
                  className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                  placeholder="Ex.: Supervisor Regional"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Descrição
                <textarea
                  required
                  rows={3}
                  value={profileForm.description}
                  onChange={(event) =>
                    setProfileForm({
                      ...profileForm,
                      description: event.target.value,
                    })
                  }
                  className="w-full resize-y border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                  placeholder="Descreva as permissões deste perfil"
                />
              </label>
              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900"
                >
                  Criar perfil
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default UsersAndProfiles;
