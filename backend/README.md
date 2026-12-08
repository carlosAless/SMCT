# Backend do SMCT

## Iniciar pela primeira vez

1. Abra um terminal na pasta `backend`.
2. Rode `npm install`.
3. Copie `.env.example` e renomeie a cópia para `.env`, sem substituir um `.env` que já esteja configurado.
4. No painel do Neon, copie a connection string PostgreSQL e coloque em `DATABASE_URL` no `.env`. Use a URL completa fornecida pelo Neon, incluindo `sslmode=require`.
5. Troque `JWT_SECRET` por uma chave privada.
6. Se as tabelas ainda não existirem, crie-as com `sql/create-auth-tables.sql`. Se já existirem, confirme que seguem esse esquema: `person(id, name, email, active)` e `"user"(id, person_id, password, active)`.
7. Para testar o login, é necessário que exista uma pessoa e um usuário associado, com a senha armazenada como hash bcrypt. `sql/create-demo-user.sql` cria uma conta local de demonstração.
8. Rode `npm run dev`.

Os dados do `.env.example` são fictícios e não conectam a um banco real. Não envie o arquivo `.env` para o Git.
O servidor testa a conexão com o banco antes de começar a escutar. `GET /health` também verifica a conexão.

Conta de demonstração: `demo@smct.local` / `Demo123!`. Use somente em desenvolvimento e remova antes de publicar.

## Como o login funciona

- `POST /auth/login` recebe `email` e `password`.
- O repository procura a pessoa e o usuário no PostgreSQL.
- O service compara a senha com bcrypt e cria o JWT.
- O controller guarda o JWT em um cookie HttpOnly chamado `smct_token`.
- `GET /auth/me` verifica o cookie e retorna os dados básicos da sessão.
- `POST /auth/logout` apaga o cookie.

A coluna se chama `password`, mas guarda o hash bcrypt da senha — nunca grave a senha em texto puro. `GET /health` confirma que a API está respondendo e conectada ao banco.

Para verificar os tipos e rodar os testes: `npm run typecheck` e `npm test`.
