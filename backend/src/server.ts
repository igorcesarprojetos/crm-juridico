import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { authRoutes } from './modules/auth/auth.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { clientesRoutes } from './modules/clientes/clientes.routes.js';
import { atendimentosRoutes } from './modules/atendimentos/atendimentos.routes.js';
import multipart from '@fastify/multipart';
import { processosRoutes } from './modules/processos/processos.routes.js';
import { anexosRoutes } from './modules/processos/anexos.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';
import { agendaRoutes } from './modules/agenda/agenda.routes.js';
import { lgpdRoutes } from './modules/lgpd/lgpd.routes.js';

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.CORS_ORIGIN?.split(',') ?? true,
  credentials: true,
});

await app.register(jwt, {
  secret: process.env.JWT_SECRET || 'dev-secret',
});

app.get('/health', async () => ({ ok: true, ts: new Date().toISOString() }));

await app.register(multipart, { limits: { fileSize: 10 * 1024 * 1024 } });

await app.register(authRoutes, { prefix: '/api/auth' });
await app.register(dashboardRoutes, { prefix: '/api/dashboard' });
await app.register(clientesRoutes, { prefix: '/api/clientes' });
await app.register(atendimentosRoutes, { prefix: '/api/atendimentos' });
await app.register(processosRoutes, { prefix: '/api/processos' });
await app.register(anexosRoutes, { prefix: '/api/anexos' });
await app.register(usersRoutes, { prefix: '/api/users' });
await app.register(agendaRoutes, { prefix: '/api/agenda' });
await app.register(lgpdRoutes, { prefix: '/api/lgpd' });

const port = Number(process.env.PORT) || 3333;
try {
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`🚀 API rodando em ${process.env.URL}:${port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}