export type UserStatus = "Ativo" | "Suspenso";

export interface AccessProfile {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  profileId: string;
  municipalities: string[];
  lastAccess: string;
  status: UserStatus;
}

export const initialProfiles: AccessProfile[] = [
  {
    id: "admin",
    name: "Admin SMT",
    description:
      "Acesso total: cadastro, emissão, suspensão, configuração e relatórios.",
    permissions: [
      "Gerenciar usuários e perfis",
      "Emitir e suspender alvarás",
      "Acessar relatórios e configurações",
    ],
  },
  {
    id: "fiscal",
    name: "Fiscal de Trânsito",
    description:
      "Consulta, scan de QR Code e registro de ocorrências. Sem editar cadastros.",
    permissions: [
      "Consultar motoristas e alvarás",
      "Validar QR Codes",
      "Registrar ocorrências",
    ],
  },
  {
    id: "operador",
    name: "Operador SMT",
    description: "Cadastro e renovação de alvarás. Sem suspender ou configurar.",
    permissions: [
      "Cadastrar motoristas",
      "Emitir e renovar alvarás",
      "Consultar ocorrências",
    ],
  },
  {
    id: "api",
    name: "Plataforma (API)",
    description: "Apenas consulta de situação de motoristas via API REST.",
    permissions: ["Consultar situação de motoristas via API"],
  },
  {
    id: "auditor",
    name: "Auditor",
    description: "Apenas visualização e exportação de dados. Somente leitura.",
    permissions: ["Visualizar dados", "Exportar relatórios"],
  },
];
