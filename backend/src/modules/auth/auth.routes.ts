import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { registrarAuditoria } from '../../lib/audit.js';
import { autenticar } from '../../middlewares/auth.js';

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(6),
});

export async function authRoutes(app: FastifyInstance) {
  app.post('/login', async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ erro: 'Dados inválidos', detalhes: parsed.error.flatten() });
    }
    const { email, senha } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.ativo) {
      return reply.status(401).send({ erro: 'Credenciais inválidas' });
    }

    const ok = await bcrypt.compare(senha, user.senhaHash);
    if (!ok) {
      await registrarAuditoria({
        userId: user.id,
        acao: 'LOGIN_FALHA',
        entidade: 'User',
        entidadeId: user.id,
        ip: request.ip,
      });
      return reply.status(401).send({ erro: 'Credenciais inválidas' });
    }

    const token = await reply.jwtSign(
      { sub: user.id, perfil: user.perfil, nome: user.nome },
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    await registrarAuditoria({
      userId: user.id,
      acao: 'LOGIN_SUCESSO',
      entidade: 'User',
      entidadeId: user.id,
      ip: request.ip,
    });

    return reply.send({
      token,
      user: { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil },
    });
  });

  app.get('/me', { preHandler: [autenticar] }, async (request) => {
    const { sub } = request.user as { sub: string };
    const user = await prisma.user.findUnique({
      where: { id: sub },
      select: { id: true, nome: true, email: true, perfil: true },
    });
    return { user };
  });
}