Meu Projeto Senior

Sistema full-stack senior com autenticação completa, API em Node.js, banco PostgreSQL, cache Redis e frontend servido por Nginx — tudo orquestrado com Docker Compose.

Status atual: ✅ Rodando — API na porta 5000, Web na porta 3000, Postgres healthy, Redis conectado.
Stack

    Backend: Node.js 20-slim, Express, JWT (access + refresh), bcryptjs
    ORM / Banco: Prisma + PostgreSQL 15-alpine
    Cache / Sessão: Redis 7-alpine
    Frontend / Proxy: Nginx 1.31
    E-mail: Resend (com fallback para modo dev)
    Orquestração: Docker + Docker Compose

Arquitetura

meu-projeto-senior/
├── backend/                 # API Node.js
│   ├── src/
│   │   ├── app.js           # app.use('/api/auth'), app.use('/api/products')
│   │   ├── server.js
│   │   ├── config/          # prisma.js, env
│   │   ├── modules/auth/    # auth.service.js, auth.controller, auth.routes
│   │   ├── modules/products/
│   │   └── shared/          # infra/cache/redis.js, middlewares
│   ├── prisma/              # schema.prisma, migrations
│   ├── package.json
│   └── Dockerfile
├── frontend/                # Build servido pelo Nginx
├── docker-compose.yml
├── docker-compose.override.yml
└── README.md

Portas
Serviço	Container	Host	Porta interna
API	api_senior	127.0.0.1:5000	5000
Web (Nginx)	web_senior	127.0.0.1:3000	80
Postgres	postgres_senior	127.0.0.1:5433	5432
Redis	redis_senior	127.0.0.1:6379	6379
Como rodar

cd ~/Documentos/meu-projeto-senior

# 1 - Build sem cache (recomendado após corrigir arquivo)
docker compose build --no-cache api

# 2 - Sobe tudo
docker compose up -d

# 3 - Confere status
docker compose ps

# 4 - Logs da API
docker compose logs api --tail 20

# 5 - Testa
curl http://localhost:5000/
curl http://localhost:3000/ -I

Saída esperada:

api_senior  | API Senior rodando porta 5000
api_senior  | Redis conectado
{"message":"API Senior OK"}
HTTP/1.1 200 OK

Abrir no navegador:

http://localhost:3000

Variáveis de ambiente (.env)

DATABASE_URL="postgresql://postgres:postgres@db:5432/meu_projeto_senior?schema=public"
REDIS_URL="redis://redis:6379"
JWT_SECRET="troque-por-um-segredo-forte"
JWT_REFRESH_SECRET="troque-por-outro-segredo-forte"
RESEND_API_KEY="re_xxx"
FRONTEND_URL="http://localhost:3000"
CORS_ORIGIN="http://localhost:3000,http://localhost:5173"
PORT=5000

    Sem RESEND_API_KEY, a API usa re_dummy_local_dev para não derrubar o boot.
    O forgot-password cai no catch e loga o link de reset no log da API em modo dev.

Endpoints

Base: http://localhost:5000

    Atenção: o prefixo é /api/auth e /api/products.
    POST /auth/register retorna 404 Rota nao encontrada. O certo é POST /api/auth/register.

Auth — /api/auth
Método	Rota	Descrição
POST	/api/auth/register	Cria usuário. Senha forte: min 8, maiúscula, minúscula, número e símbolo
POST	/api/auth/login	Retorna accessToken + refreshToken
POST	/api/auth/refresh	Rotaciona refresh token (revoga o antigo)
POST	/api/auth/logout	Revoga refresh token
GET	/api/auth/me	Retorna usuário logado (Bearer token)
POST	/api/auth/forgot-password	Gera token de reset (15 min) e envia e-mail / loga link em dev
POST	/api/auth/reset-password	Redefine senha com token

Exemplo — registrar:

curl -i -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Helton","email":"helton@teste.com","password":"Teste@123"}'

Exemplo — login:

curl -i -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"helton@teste.com","password":"Teste@123"}'

Products — /api/products
Método	Rota	Descrição
GET	/api/products	Lista produtos
POST	/api/products	Cria produto (requer auth)
Health
Método	Rota	Descrição
GET	/	{"message":"API Senior OK"}
GET	/health	{"status":"ok","uptime":...}
Segurança implementada

    Hash de senha com bcrypt (10 rounds)
    Access token JWT 15 min
    Refresh token JWT 7 dias, com jti, hash SHA-256 no banco e controle no Redis
    Rotação + revogação de refresh token
    Token de reset com hash SHA-256, expiração 15 min e revogação de todos os refresh tokens após reset
    Validação de senha forte

Troubleshooting
API em Restarting (1) com SyntaxError na linha 4 de auth.service.js

Causa: arquivo corrompido ao copiar código do chat (chips / caracteres especiais).

Fix sem copiar arquivo:

git restore backend/src/modules/auth/auth.service.js
sed -i "s/const resend = new Resend(process.env.RESEND_API_KEY);/const resend = new Resend(process.env.RESEND_API_KEY || 're_dummy_local_dev');/" backend/src/modules/auth/auth.service.js
grep -n "resend =" backend/src/modules/auth/auth.service.js
docker compose build --no-cache api
docker compose up -d

404 Rota nao encontrada no register

Você usou /auth/register. O certo é /api/auth/register — ver backend/src/app.js:

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);

Web com host not found in upstream "api"

É consequência do api fora do ar. Quando o api subir, o web sobe junto. Não mexa no Nginx.
unknown flag: --no-cache no up

O certo é:

docker compose build --no-cache api
docker compose up -d api

Não:

docker compose up -d --build --no-cache api

curl: (7) Failed to connect na 5000 / 3000

docker compose ps -a
docker compose logs api --tail 80
docker compose logs web --tail 20

Falta tabela no banco

docker compose exec api npx prisma migrate deploy
docker compose restart api

Comandos úteis

docker compose ps
docker compose logs -f api
docker compose logs api --tail 50
docker compose exec api sh
docker compose down
docker compose down -v   # apaga volumes - cuidado, apaga o banco

Deploy / Produção

    Trocar JWT_SECRET e JWT_REFRESH_SECRET por segredos fortes
    Configurar RESEND_API_KEY real e FRONTEND_URL com domínio real
    Usar docker compose build --no-cache antes do primeiro up -d em produção
    Não commitar .env

Autor

Helton de Souza Machado — Full Stack Developer (PHP, Laravel, Node.js, Docker, MySQL/PostgreSQL)
LinkedIn: https://www.linkedin.com/in/heltonmachado-dev/