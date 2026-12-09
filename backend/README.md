# Backend do SMCT

## Iniciar pela primeira vez

1. Abra um terminal na pasta `backend`.
2. Rode `npm install`.
3. Copie `.env.example` e renomeie a cópia para `.env`, sem substituir um `.env` que já esteja configurado.
4. No painel do Neon, copie a connection string PostgreSQL e coloque em `DATABASE_URL` no `.env`. Use a URL completa fornecida pelo Neon, incluindo `sslmode=require`.
5. Troque `JWT_SECRET` por uma chave privada.
6. As tabelas de autenticação devem seguir esse esquema: `person(id, name, email, active)` e `"user"(id, login, password, person_id, active)`.
7. Cadastros com senha em hash bcrypt funcionam normalmente. Para dados locais de teste com senha em texto puro, defina `ALLOW_PLAINTEXT_PASSWORDS=true` no `.env`.
8. Rode `npm run dev`.

Os dados do `.env.example` são fictícios e não conectam a um banco real. Não envie o arquivo `.env` para o Git.
`GET /health` verifica a conexão com o banco.

O suporte a senhas em texto puro é apenas para desenvolvimento: o backend ignora essa opção quando `NODE_ENV=production`. Nunca armazene senhas em texto puro em produção.

## Como o login funciona

- `POST /auth/login` recebe `email` e `password`.
- O repository procura a pessoa e o usuário no PostgreSQL.
- O service compara a senha com bcrypt e cria o JWT.
- O controller guarda o JWT em um cookie HttpOnly chamado `smct_token`.
- `GET /auth/me` verifica o cookie e retorna os dados básicos da sessão.
- Após autenticar, o frontend direciona para `/dashboard`; a sessão é restaurada ao recarregar a página.
- `POST /auth/logout` apaga o cookie e encerra a sessão.

A coluna se chama `password`; em produção ela deve guardar um hash bcrypt, nunca a senha em texto puro. `GET /health` confirma que a API está respondendo e conectada ao banco.

Para verificar os tipos e rodar os testes: `npm run typecheck` e `npm test`.
