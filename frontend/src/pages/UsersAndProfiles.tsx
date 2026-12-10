import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  type AccessProfile,
  type SystemUser,
  type UserStatus,
} from "../data/mockManagementData";

interface UsersAndProfilesProps {
  users: SystemUser[];
  profiles: AccessProfile[];
  usersLoading: boolean;
  usersError: string | null;
  onSaveUser: (user: UserSaveInput) => Promise<void>;
  onSaveProfile: (profile: AccessProfile) => void;
}

export interface UserAddressInput {
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  zipCode: string;
  stateCode: string;
  stateName: string;
  cityName: string;
}

export type UserSaveInput = Omit<SystemUser, "id" | "lastAccess"> & {
  id?: string;
  password?: string;
  mobile?: string;
  address?: UserAddressInput;
};

interface UserForm {
  name: string;
  email: string;
  profileId: string;
  status: UserStatus;
  password: string;
  mobile: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  zipCode: string;
  stateCode: string;
  cityName: string;
}

interface IbgeState {
  id: number;
  nome: string;
  sigla: string;
}

interface IbgeCity {
  id: number;
  nome: string;
}

interface ViaCepAddress {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

interface ProfileForm {
  name: string;
  description: string;
}

const emptyUserForm: UserForm = {
  name: "",
  email: "",
  profileId: "",
  status: "Ativo",
  password: "",
  mobile: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  zipCode: "",
  stateCode: "",
  cityName: "",
};

const ibgeApiUrl =
  "https://servicodados.ibge.gov.br/api/v1/localidades";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isIbgeStateList(value: unknown): value is IbgeState[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item: unknown) =>
        isRecord(item) &&
        typeof item.id === "number" &&
        typeof item.nome === "string" &&
        typeof item.sigla === "string",
    )
  );
}

function isIbgeCityList(value: unknown): value is IbgeCity[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item: unknown) =>
        isRecord(item) &&
        typeof item.id === "number" &&
        typeof item.nome === "string",
    )
  );
}

function isViaCepAddress(value: unknown): value is ViaCepAddress {
  return (
    isRecord(value) &&
    typeof value.cep === "string" &&
    typeof value.logradouro === "string" &&
    typeof value.bairro === "string" &&
    typeof value.localidade === "string" &&
    typeof value.uf === "string" &&
    (value.erro === undefined || typeof value.erro === "boolean")
  );
}

function UsersAndProfiles({
  users,
  profiles,
  usersLoading,
  usersError,
  onSaveUser,
  onSaveProfile,
}: UsersAndProfilesProps) {
  const [activeTab, setActiveTab] = useState<"users" | "profiles">("users");
  const [search, setSearch] = useState("");
  const [profileFilter, setProfileFilter] = useState("all");
  const [userForm, setUserForm] = useState<UserForm>(emptyUserForm);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileForm>({
    name: "",
    description: "",
  });
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [states, setStates] = useState<IbgeState[]>([]);
  const [cities, setCities] = useState<IbgeCity[]>([]);
  const [isLoadingStates, setIsLoadingStates] = useState(false);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLookingUpCep, setIsLookingUpCep] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const cepLookupInProgress = useRef(false);
  const passwordChecks = [
    { label: "Pelo menos uma letra minúscula", valid: /\p{Ll}/u.test(userForm.password) },
    { label: "Pelo menos uma letra maiúscula", valid: /\p{Lu}/u.test(userForm.password) },
    { label: "Pelo menos um número", valid: /\p{N}/u.test(userForm.password) },
    { label: "Pelo menos um símbolo", valid: /[\p{P}\p{S}]/u.test(userForm.password) },
    {
      label: "As senhas coincidem",
      valid:
        userForm.password.length > 0 &&
        confirmPassword.length > 0 &&
        userForm.password === confirmPassword,
    },
  ];

  useEffect(() => {
    if (!isUserModalOpen || editingUserId) {
      return;
    }

    const controller = new AbortController();
    const loadStates = async () => {
      setIsLoadingStates(true);
      setLocationError(null);

      try {
        const response = await fetch(
          `${ibgeApiUrl}/estados?orderBy=nome`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error("Não foi possível carregar os estados pelo IBGE.");
        }

        const result: unknown = await response.json();
        if (!isIbgeStateList(result)) {
          throw new Error("A API do IBGE retornou estados em formato inválido.");
        }

        setStates(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLocationError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os estados.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingStates(false);
        }
      }
    };

    void loadStates();
    return () => controller.abort();
  }, [editingUserId, isUserModalOpen]);

  useEffect(() => {
    if (!isUserModalOpen || editingUserId || !userForm.stateCode) {
      return;
    }

    const controller = new AbortController();
    const loadCities = async () => {
      setIsLoadingCities(true);
      setLocationError(null);

      try {
        const response = await fetch(
          `${ibgeApiUrl}/estados/${encodeURIComponent(userForm.stateCode)}/municipios?orderBy=nome`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error("Não foi possível carregar os municípios pelo IBGE.");
        }

        const result: unknown = await response.json();
        if (!isIbgeCityList(result)) {
          throw new Error(
            "A API do IBGE retornou municípios em formato inválido.",
          );
        }

        setCities(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLocationError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os municípios.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingCities(false);
        }
      }
    };

    void loadCities();
    return () => controller.abort();
  }, [editingUserId, isUserModalOpen, userForm.stateCode]);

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
    setUserFormError(null);
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setCities([]);
    setLocationError(null);
    setUserForm({
      ...emptyUserForm,
      profileId: profiles[0]?.id ?? "",
    });
    setFeedback("");
    setIsUserModalOpen(true);
  };

  const openEditUser = (user: SystemUser) => {
    setEditingUserId(user.id);
    setUserFormError(null);
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setUserForm({
      ...emptyUserForm,
      name: user.name,
      email: user.email,
      profileId: user.profileId,
      status: user.status,
    });
    setFeedback("");
    setIsUserModalOpen(true);
  };

  const lookupCep = async () => {
    if (cepLookupInProgress.current) {
      return;
    }

    const digits = userForm.zipCode.replace(/\D/g, "");
    if (digits.length !== 8) {
      setLocationError("Informe um CEP válido com 8 números.");
      return;
    }

    cepLookupInProgress.current = true;
    setIsLookingUpCep(true);
    setLocationError(null);

    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      if (!response.ok) {
        throw new Error("Não foi possível consultar o CEP no ViaCEP.");
      }

      const result: unknown = await response.json();
      if (
        !isViaCepAddress(result) ||
        result.erro === true
      ) {
        throw new Error("CEP não encontrado. Verifique o número informado.");
      }

      const stateCode = result.uf.toUpperCase();
      let availableStates = states;
      if (availableStates.length === 0) {
        const statesResponse = await fetch(`${ibgeApiUrl}/estados?orderBy=nome`);
        if (!statesResponse.ok) {
          throw new Error("Não foi possível carregar os estados pelo IBGE.");
        }

        const statesResult: unknown = await statesResponse.json();
        if (!isIbgeStateList(statesResult)) {
          throw new Error("A API do IBGE retornou estados em formato inválido.");
        }
        availableStates = statesResult;
        setStates(statesResult);
      }

      const state = availableStates.find((item) => item.sigla === stateCode);
      if (!state) {
        throw new Error(
          "O estado retornado pelo ViaCEP não está disponível na lista do IBGE. Tente novamente.",
        );
      }

      const citiesResponse = await fetch(
        `${ibgeApiUrl}/estados/${encodeURIComponent(stateCode)}/municipios?orderBy=nome`,
      );
      if (!citiesResponse.ok) {
        throw new Error("Não foi possível carregar os municípios pelo IBGE.");
      }

      const citiesResult: unknown = await citiesResponse.json();
      if (!isIbgeCityList(citiesResult)) {
        throw new Error("A API do IBGE retornou municípios em formato inválido.");
      }

      const matchedCity = citiesResult.find(
        (city) =>
          city.nome.localeCompare(result.localidade, "pt-BR", {
            sensitivity: "base",
          }) === 0,
      );
      if (!matchedCity) {
        throw new Error(
          "O município retornado pelo ViaCEP não foi encontrado na lista do IBGE.",
        );
      }

      setCities(citiesResult);
      setUserForm((current) => ({
        ...current,
        zipCode: result.cep,
        street: result.logradouro || current.street,
        neighborhood: result.bairro || current.neighborhood,
        stateCode,
        cityName: matchedCity.nome,
      }));
    } catch (error) {
      setLocationError(
        error instanceof TypeError
          ? "Não foi possível conectar ao serviço de CEP. Verifique sua conexão e tente novamente."
          : error instanceof Error
            ? error.message
            : "Não foi possível consultar o CEP.",
      );
    } finally {
      cepLookupInProgress.current = false;
      setIsLookingUpCep(false);
    }
  };

  const saveUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUserFormError(null);
    setIsSavingUser(true);

    try {
      if (
        !editingUserId &&
        (!/\p{Ll}/u.test(userForm.password) ||
          !/\p{Lu}/u.test(userForm.password) ||
          !/\p{N}/u.test(userForm.password) ||
          !/[\p{P}\p{S}]/u.test(userForm.password))
      ) {
        throw new Error(
          "A senha deve conter letras minúsculas e maiúsculas, número e símbolo.",
        );
      }

      if (!editingUserId && userForm.password !== confirmPassword) {
        throw new Error("A senha e a confirmação de senha não coincidem.");
      }

      const selectedState = states.find(
        (state) => state.sigla === userForm.stateCode,
      );
      if (!editingUserId && !selectedState) {
        throw new Error("Selecione um estado válido.");
      }

      await onSaveUser({
        id: editingUserId ?? undefined,
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        profileId: userForm.profileId,
        municipalities: editingUserId
          ? users.find((user) => user.id === editingUserId)?.municipalities ?? []
          : userForm.cityName
            ? [userForm.cityName]
            : [],
        status: userForm.status,
        password: editingUserId ? undefined : userForm.password,
        mobile: editingUserId ? undefined : userForm.mobile.trim(),
        address: editingUserId
          ? undefined
          : {
              street: userForm.street.trim(),
              number: userForm.number.trim(),
              complement: userForm.complement.trim(),
              neighborhood: userForm.neighborhood.trim(),
              zipCode: userForm.zipCode.trim(),
              stateCode: userForm.stateCode,
              stateName: selectedState?.nome ?? "",
              cityName: userForm.cityName,
            },
      });
      setIsUserModalOpen(false);
      setUserForm(emptyUserForm);
      setFeedback(
        editingUserId
          ? "Alterações do usuário atualizadas nesta tela."
          : "Usuário cadastrado no banco.",
      );
    } catch (error) {
      setUserFormError(
        error instanceof TypeError
          ? "Não foi possível conectar ao servidor para cadastrar o usuário."
          : error instanceof Error
            ? error.message
            : "Não foi possível salvar o usuário.",
      );
    } finally {
      setIsSavingUser(false);
    }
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
    setFeedback("Perfil adicionado nesta tela.");
  };

  const profileName = (profileId: string) =>
    profiles.find((profile) => profile.id === profileId)?.name ??
    "—";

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
          disabled={activeTab === "users" && usersLoading}
          onClick={() =>
            activeTab === "users"
              ? openNewUser()
              : setIsProfileModalOpen(true)
          }
          className="bg-blue-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-900 disabled:cursor-wait disabled:opacity-60"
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
          {feedback}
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
                  {usersLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center text-sm text-slate-500"
                      >
                        Carregando usuários...
                      </td>
                    </tr>
                  ) : usersError ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-10 text-center text-sm text-red-700"
                        role="alert"
                      >
                        {usersError}
                      </td>
                    </tr>
                  ) : visibleUsers.map((user) => {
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
                  {!usersLoading && !usersError && visibleUsers.length === 0 && (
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
            className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto border border-slate-300 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-200 p-6">
              <div>
                <h3 id="user-modal-title" className="text-xl font-bold">
                  {editingUserId ? "Editar usuário" : "Cadastrar usuário"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Todos os campos exibidos são obrigatórios.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                aria-label="Fechar formulário"
                disabled={isSavingUser}
                className="px-2 py-1 text-xl text-slate-500 hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60"
              >
                ×
              </button>
            </div>
            <form onSubmit={saveUser} className="space-y-4 p-6">
              {userFormError && (
                <p
                  className="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="alert"
                >
                  {userFormError}
                </p>
              )}
              {locationError && (
                <p
                  className="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  role="alert"
                >
                  {locationError}
                </p>
              )}
              {!editingUserId && (
                <div>
                  <label
                    htmlFor="user-cep"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    CEP
                  </label>
                  <div>
                    <input
                      id="user-cep"
                      required
                      autoFocus
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={9}
                      value={userForm.zipCode}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 8);
                        const formatted =
                          digits.length > 5
                            ? `${digits.slice(0, 5)}-${digits.slice(5)}`
                            : digits;
                        setLocationError(null);
                        setCities([]);
                        setUserForm({
                          ...userForm,
                          zipCode: formatted,
                          street: "",
                          neighborhood: "",
                          stateCode: "",
                          cityName: "",
                        });
                      }}
                      onBlur={() => {
                        if (userForm.zipCode.replace(/\D/g, "").length === 8) {
                          void lookupCep();
                        }
                      }}
                      className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                      placeholder="00000-000"
                    />
                    {isLookingUpCep && (
                      <p className="mt-1 text-xs text-slate-500" role="status">
                        Consultando CEP...
                      </p>
                    )}
                  </div>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Nome completo
                  <input
                    required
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
              </div>
              {editingUserId ? (
                <label className="space-y-1.5 text-sm font-medium">
                  Status
                  <select
                    required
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-1.5 text-sm font-medium">
                    Senha
                    <span className="flex border border-slate-300 focus-within:border-blue-700">
                      <input
                        required
                        minLength={6}
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={userForm.password}
                        onChange={(event) =>
                          setUserForm({
                            ...userForm,
                            password: event.target.value,
                          })
                        }
                        className="min-w-0 flex-1 px-3 py-2.5 font-normal outline-none"
                        placeholder="Senha"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                        aria-pressed={showPassword}
                        className="px-3 text-slate-600 hover:bg-slate-100"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-5 w-5"
                        >
                          <path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" />
                          <circle cx="12" cy="12" r="2.5" />
                          {showPassword && <path d="m4 4 16 16" />}
                        </svg>
                      </button>
                    </span>
                  </label>
                  <label className="space-y-1.5 text-sm font-medium">
                    Confirmar senha
                    <span className="flex border border-slate-300 focus-within:border-blue-700">
                      <input
                        required
                        minLength={6}
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) =>
                          setConfirmPassword(event.target.value)
                        }
                        className="min-w-0 flex-1 px-3 py-2.5 font-normal outline-none"
                        placeholder="Confirme a senha"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword((visible) => !visible)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Ocultar confirmação de senha"
                            : "Mostrar confirmação de senha"
                        }
                        aria-pressed={showConfirmPassword}
                        className="px-3 text-slate-600 hover:bg-slate-100"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="h-5 w-5"
                        >
                          <path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" />
                          <circle cx="12" cy="12" r="2.5" />
                          {showConfirmPassword && <path d="m4 4 16 16" />}
                        </svg>
                      </button>
                    </span>
                  </label>
                </div>
              )}
              {!editingUserId && (
                <ul
                  className="grid gap-1 text-xs sm:grid-cols-2"
                  aria-label="Requisitos da senha"
                  aria-live="polite"
                >
                  {passwordChecks.map((check) => (
                    <li
                      key={check.label}
                      className={
                        check.valid ? "text-emerald-700" : "text-slate-500"
                      }
                    >
                      <span aria-hidden="true">
                        {check.valid ? "✓ " : "○ "}
                      </span>
                      {check.label}
                    </li>
                  ))}
                </ul>
              )}
              {!editingUserId && (
                <>
                  <div className="border-t border-slate-200 pt-4">
                    <h4 className="font-semibold text-slate-900">Contato e endereço</h4>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5 text-sm font-medium">
                      Celular
                      <input
                        required
                        type="tel"
                        value={userForm.mobile}
                        onChange={(event) =>
                          setUserForm({
                            ...userForm,
                            mobile: event.target.value,
                          })
                        }
                        className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                        placeholder="(00) 00000-0000"
                      />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">
                      País
                      <select
                        required
                        value="BR"
                        disabled
                        className="w-full border border-slate-300 bg-slate-100 px-3 py-2.5 font-normal text-slate-700"
                      >
                        <option value="BR">Brasil</option>
                      </select>
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5 text-sm font-medium">
                      Estado
                      <select
                        required
                        value={userForm.stateCode}
                        disabled={isLoadingStates || states.length === 0}
                        onChange={(event) =>
                          {
                            setCities([]);
                            setLocationError(null);
                            setUserForm({
                              ...userForm,
                              stateCode: event.target.value,
                              cityName: "",
                            });
                          }
                        }
                        className="w-full border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-blue-700 disabled:bg-slate-100"
                      >
                        <option value="">
                          {isLoadingStates ? "Carregando estados..." : "Selecione"}
                        </option>
                        {states.map((state) => (
                          <option key={state.id} value={state.sigla}>
                            {state.nome} ({state.sigla})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">
                      Município
                      <select
                        required
                        value={userForm.cityName}
                        disabled={
                          !userForm.stateCode ||
                          isLoadingCities ||
                          cities.length === 0
                        }
                        onChange={(event) =>
                          setUserForm({
                            ...userForm,
                            cityName: event.target.value,
                          })
                        }
                        className="w-full border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-blue-700 disabled:bg-slate-100"
                      >
                        <option value="">
                          {isLoadingCities ? "Carregando cidades..." : "Selecione"}
                        </option>
                        {cities.map((city) => (
                          <option key={city.id} value={city.nome}>
                            {city.nome}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="block space-y-1.5 text-sm font-medium">
                    Rua
                    <input
                      required
                      maxLength={255}
                      value={userForm.street}
                      onChange={(event) =>
                        setUserForm({
                          ...userForm,
                          street: event.target.value,
                        })
                      }
                      className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                    />
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5 text-sm font-medium">
                      Número
                      <input
                        required
                        maxLength={20}
                        value={userForm.number}
                        onChange={(event) =>
                          setUserForm({
                            ...userForm,
                            number: event.target.value,
                          })
                        }
                        className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                      />
                    </label>
                    <label className="space-y-1.5 text-sm font-medium">
                      Bairro
                      <input
                        required
                        maxLength={255}
                        value={userForm.neighborhood}
                        onChange={(event) =>
                          setUserForm({
                            ...userForm,
                            neighborhood: event.target.value,
                          })
                        }
                        className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                      />
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-1.5 text-sm font-medium">
                      Complemento
                      <input
                        maxLength={255}
                        value={userForm.complement}
                        onChange={(event) =>
                          setUserForm({
                            ...userForm,
                            complement: event.target.value,
                          })
                        }
                        className="w-full border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700"
                      />
                    </label>
                    <div className="hidden sm:block" aria-hidden="true" />
                  </div>
                </>
              )}
              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  disabled={isSavingUser}
                  className="border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="bg-blue-800 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-900 disabled:cursor-wait disabled:opacity-60"
                >
                  {isSavingUser
                    ? "Salvando..."
                    : editingUserId
                      ? "Salvar alterações"
                      : "Cadastrar usuário"}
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
