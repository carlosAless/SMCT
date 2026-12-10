# SMCT

### Sistema Municipal de Credenciamento de Trânsito

Aplicação web para apoiar a gestão municipal de credenciamentos, com autenticação, cadastro de usuários e persistência de dados em PostgreSQL no Neon.

![Node.js 20.19+ ou 22.12+](https://img.shields.io/badge/Node.js-20.19%2B%20%7C%2022.12%2B-339933?logo=node.js&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)

---

## Índice

- [Visão geral](#visão-geral)
- [Deploy em produção](#deploy-em-produção)
- [Funcionalidades](#funcionalidades)
- [Tecnologias e arquitetura](#tecnologias-e-arquitetura)
- [Pré-requisitos](#pré-requisitos)
- [Configuração e execução](#configuração-e-execução)
- [Banco de dados](#banco-de-dados)
- [API](#api)
- [Validações de cadastro](#validações-de-cadastro)
- [Comandos úteis](#comandos-úteis)
- [Estrutura do projeto](#estrutura-do-projeto)

## Visão geral

O SMCT é dividido em duas aplicações:

| Aplicação | Responsabilidade | Local | Produção |
| --- | --- | --- | --- |
| Frontend | Interface web, login, dashboard e cadastro de usuários | `http://localhost:5173` | [smct-kappa.vercel.app](https://smct-kappa.vercel.app/) |
| Backend | API REST, autenticação e acesso ao PostgreSQL | `http://localhost:3030` | [smct.onrender.com](https://smct.onrender.com/) |

O frontend e o backend são iniciados separadamente. O navegador envia as credenciais de sessão em um cookie HttpOnly.

## Deploy em produção

- **Frontend:** hospedado na Vercel em [https://smct-kappa.vercel.app/](https://smct-kappa.vercel.app/).
- **API:** hospedada no Render em [https://smct.onrender.com](https://smct.onrender.com).
- **Saúde da API:** [https://smct.onrender.com/health](https://smct.onrender.com/health).
- **Banco:** PostgreSQL hospedado no Neon.

Configure as variáveis nos painéis dos respectivos serviços:

| Serviço | Variável | Valor |
| --- | --- | --- |
| Vercel | `VITE_API_URL` | `https://smct.onrender.com` |
| Render | `DATABASE_URL` | Connection string PostgreSQL do Neon |
| Render | `FRONTEND_ORIGINS` | `https://smct-kappa.vercel.app` |
| Render | `JWT_SECRET` | Segredo forte e exclusivo para assinar sessões |
| Render | `NODE_ENV` | `production` |
| Render | `PORT` | Porta fornecida automaticamente pelo Render; não fixe `3030` |

`FRONTEND_ORIGINS` deve conter somente a origem do site, sem barra final ou caminho. `NODE_ENV=production` habilita o cookie `SameSite=None; Secure`, necessário para a sessão entre a Vercel e o Render. Após alterar variáveis ou publicar mudanças no backend, aguarde o deploy do Render e faça login novamente.

O backend também aceita `BOOTSTRAP_SECRET` para proteger a criação inicial do primeiro usuário. Se não for configurada, o backend usa `JWT_SECRET` como alternativa.

## Funcionalidades

- Login por e-mail e senha com sessão autenticada.
- Cadastro e listagem de usuários persistidos no banco.
- Gravação de pessoa, conta, e-mail, celular e endereço.
- Consulta automática do endereço pelo CEP via [ViaCEP](https://viacep.com.br/).
- Seleção de estado e município com dados do [IBGE](https://servicodados.ibge.gov.br/).
- Indicadores, alertas e plataformas no dashboard.

> **Nota:** os indicadores, alertas e plataformas do dashboard são dados demonstrativos. Perfis e permissões também são mantidos apenas na interface e ainda não têm persistência no banco.

## Tecnologias e arquitetura

| Camada | Tecnologias |
| --- | --- |
| Frontend | React, TypeScript, Vite e Tailwind CSS |
| Backend | Node.js, TypeScript e Express |
| Validação | Zod |
| Banco de dados | PostgreSQL no Neon |
| Senhas | bcrypt |
| Endereço | ViaCEP e API de localidades do IBGE |

```mermaid
flowchart LR
    U[Usuário] --> F[Frontend React]
    F -->|API REST e cookie HttpOnly| B[Backend Express]
    B -->|SQL| D[(PostgreSQL / Neon)]
    F -->|Consulta de CEP| V[ViaCEP]
    F -->|Estados e municípios| I[API do IBGE]
```

## Pré-requisitos

- Node.js `20.19+` ou `22.12+`.
- npm.
- Banco PostgreSQL acessível pelo backend, como uma instância Neon.
- Tabelas do banco criadas conforme o esquema descrito em [Banco de dados](#banco-de-dados).

## Configuração e execução

### 1. Obter o projeto

```bash
git clone https://github.com/carlosAless/SMCT.git
cd SMCT
```

### 2. Configurar o backend

Em um terminal:

```bash
cd backend
npm install
```

Crie o arquivo `backend/.env` a partir do exemplo. No PowerShell:

```powershell
Copy-Item .env.example .env
```

No macOS/Linux:

```bash
cp .env.example .env
```

Edite `backend/.env` e configure:

```env
PORT=3030
FRONTEND_ORIGINS=http://localhost:5173
DATABASE_URL=postgresql://...
JWT_SECRET=uma-chave-secreta-forte
BOOTSTRAP_SECRET=outra-chave-secreta-forte
```

Use a connection string PostgreSQL do Neon em `DATABASE_URL`. Gere segredos fortes e exclusivos para `JWT_SECRET` e `BOOTSTRAP_SECRET`. O arquivo `.env` contém credenciais e não deve ser enviado ao Git.

Inicie a API:

```bash
npm run dev
```

O endpoint [`/health`](http://localhost:3030/health) confirma que a API está conectada ao banco.

### 3. Configurar o frontend

Em outro terminal, na raiz do projeto:

```bash
cd frontend
npm install
npm run dev
```

Abra [`http://localhost:5173`](http://localhost:5173). Por padrão, o frontend usa a API em `http://localhost:3030`. Para alterar esse endereço, configure `VITE_API_URL` no ambiente do Vite.

### Primeiro usuário

Se ainda não houver usuários cadastrados, o endpoint `POST /users/bootstrap` cria a primeira conta mediante o segredo no header `x-bootstrap-secret`. Esse endpoint só fica disponível enquanto a tabela `"user"` estiver vazia. Depois da criação inicial, cadastros devem ser feitos pela rota autenticada `POST /users`.

## Banco de dados

O backend usa o esquema PostgreSQL existente. O cadastro de usuários depende destas tabelas e relações:

- `person` e `"user"` para dados pessoais e autenticação.
- `person_contact` e `contact` para e-mail e celular.
- `country`, `state` e `city` para referências de localização.
- `address` e `person_address` para o endereço da pessoa.

O tipo enum `contact_type` deve aceitar `email` e `mobile`. As tabelas precisam ter as chaves estrangeiras e restrições do esquema do projeto; em especial, `country.code` e a combinação de país/estado devem permitir localizar ou inserir as referências de localização.

As senhas são armazenadas como hashes bcrypt. O login rejeita valores que não sejam hashes bcrypt; redefina ou converta com segurança qualquer senha legada antes de usar essas contas.

## API

As rotas marcadas como **Sessão** exigem o cookie `smct_token`. O logout pode ser chamado sem sessão e remove o cookie, se existir.

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/health` | Público | Verifica API e conexão com o banco |
| `POST` | `/auth/login` | Público | Autentica com e-mail e senha |
| `GET` | `/auth/me` | Sessão | Retorna o usuário autenticado |
| `POST` | `/auth/logout` | Público | Encerra a sessão e remove o cookie |
| `GET` | `/users` | Sessão | Lista usuários cadastrados |
| `POST` | `/users` | Sessão | Cadastra usuário, contatos e endereço |
| `POST` | `/users/bootstrap` | Segredo de bootstrap | Cadastra a primeira conta, apenas com a tabela de usuários vazia |

O endpoint de cadastro espera `name`, `email`, `password`, `mobile` e `address`. O endereço contém rua, número, bairro, CEP, UF, nome do estado e município; `complement` é opcional.

## Validações de cadastro

- Nome, e-mail, senha, celular e os dados de endereço obrigatórios não podem ficar vazios.
- A senha deve conter letra minúscula, letra maiúscula, número e símbolo.
- A confirmação da senha deve coincidir com a senha informada.
- O complemento do endereço é opcional.
- Senhas são protegidas com bcrypt antes de serem gravadas no banco.

## Comandos úteis

Execute os comandos dentro da pasta correspondente (`frontend` ou `backend`).

| Projeto | Comando | Finalidade |
| --- | --- | --- |
| Frontend | `npm run dev` | Inicia o servidor de desenvolvimento |
| Frontend | `npm run build` | Verifica tipos e gera build de produção |
| Frontend | `npm run lint` | Executa o ESLint |
| Backend | `npm run dev` | Inicia a API em modo de desenvolvimento |
| Backend | `npm run build` | Compila o TypeScript |
| Backend | `npm run typecheck` | Verifica os tipos sem gerar arquivos |
| Backend | `npm test` | Executa os testes |

## Estrutura do projeto

```text
SMCT/
├── backend/
│   ├── src/
│   │   ├── config/          # Conexão com PostgreSQL
│   │   ├── controllers/     # Controladores HTTP
│   │   ├── middlewares/     # Autenticação e middlewares
│   │   ├── repository/      # Consultas e persistência
│   │   ├── routes/          # Rotas da API
│   │   ├── schemas/         # Validação de entrada
│   │   └── services/        # Regras de negócio
│   └── tests/               # Testes do backend
└── frontend/
    └── src/
        ├── data/            # Dados de interface e perfis demonstrativos
        ├── pages/           # Login, dashboard e usuários
        └── schemas/         # Validação de formulários
```
