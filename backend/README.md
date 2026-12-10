# Backend do SMCT

## Iniciar pela primeira vez

1. Abra um terminal na pasta `backend`.
2. Rode `npm install`.
3. Copie `.env.example` e renomeie a cópia para `.env`, sem substituir um `.env` que já esteja configurado.
4. No painel do Neon, copie a connection string PostgreSQL e coloque em `DATABASE_URL` no `.env`. Use a URL completa fornecida pelo Neon, incluindo `sslmode=require`.
5. Troque `JWT_SECRET` por uma chave privada.
6. As tabelas de autenticação devem seguir esse esquema: `person(id, name, email, active)` e `"user"(id, login, password, person_id, active)`. O cadastro também requer `person_contact`, `contact`, `country`, `state`, `city`, `address` e `person_address`, conforme o esquema do projeto.
7. A coluna `password` deve armazenar somente hashes bcrypt. Senhas em texto puro são rejeitadas em todos os ambientes.
8. Rode `npm run dev`.

Os dados do `.env.example` são fictícios e não conectam a um banco real. Não envie o arquivo `.env` para o Git.
`GET /health` verifica a conexão com o banco.

Não armazene senhas em texto puro. Converta ou redefina senhas existentes antes de habilitar o login com bcrypt obrigatório.

## Como o login funciona

- `POST /auth/login` recebe `email` e `password`.
- O repository procura a pessoa e o usuário no PostgreSQL.
- O service compara a senha com bcrypt e cria o JWT; valores que não sejam hashes bcrypt são rejeitados.
- O controller guarda o JWT em um cookie HttpOnly chamado `smct_token`.
- Em produção, configure `NODE_ENV=production` para que o cookie use `SameSite=None; Secure` e funcione entre o frontend na Vercel e a API no Render.
- `GET /auth/me` verifica o cookie e retorna os dados básicos da sessão.
- Após autenticar, o frontend direciona para `/dashboard`; a sessão é restaurada ao recarregar a página.
- `POST /auth/logout` apaga o cookie e encerra a sessão.
- `GET /users` lista os usuários e exige uma sessão autenticada.
- `POST /users` cadastra pessoa, conta, contatos e endereço em uma transação; exige sessão autenticada e salva a senha com bcrypt. País, estado e cidade são associados às tabelas de referência existentes.

Para criar a primeira conta quando o banco estiver vazio, `POST /users/bootstrap` aceita o segredo `x-bootstrap-secret` configurado em `BOOTSTRAP_SECRET`. O endpoint deixa de funcionar após existir pelo menos um usuário. Não use esse endpoint sem uma chave exclusiva em ambientes compartilhados.

O formulário consulta a API de localidades do IBGE para os estados e municípios brasileiros e o ViaCEP para preencher o endereço. O e-mail é registrado como contato principal. Nome, e-mail, senha, celular, CEP, rua, número, bairro, estado e município são obrigatórios no cadastro; complemento é opcional.

A coluna se chama `password`; em todos os ambientes ela deve guardar um hash bcrypt, nunca a senha em texto puro. `GET /health` confirma que a API está respondendo e conectada ao banco.

Para verificar os tipos e rodar os testes: `npm run typecheck` e `npm test`.
