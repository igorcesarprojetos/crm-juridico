import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { registrarAuditoria } from '../../lib/audit.js';
import { autenticar, exigirPerfil } from '../../middlewares/auth.js';

const novoSchema = z.object({
  nome: z.string().min(3),
  email: z.string().email(),
  senha: z.string().min(6),
  perfil: z.enum(['ADMIN', 'ADVOGADO', 'SECRETARIA']).default('ADVOGADO'),
});

const editarSchema = z.object({
  nome: z.string().min(3).optional(),
  senha: z.string().min(6).optional(),
  perfil: z.enum(['ADMIN', 'ADVOGADO', 'SECRETARIA']).optional(),
  ativo: z.boolean().optional(),
});

export async function usersRoutes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  // Lista pública (para selects) — qualquer autenticado
  app.get('/', async () => {
    const users = await prisma.user.findMany({
      where: { ativo: true },
      select: { id: true, nome: true, perfil: true },
      orderBy: { nome: 'asc' },
    });
    return { users };
  });

  // Lista completa (admin)
  app.get('/admin', { preHandler: [exigirPerfil('ADMIN')] }, async () => {
    const users = await prisma.user.findMany({
      select: { id: true, nome: true, email: true, perfil: true, ativo: true, createdAt: true },
      orderBy: { nome: 'asc' },
    });
    return { users };
  });

  // Criar (admin)
  app.post('/', { preHandler: [exigirPerfil('ADMIN')] }, async (request, reply) => {
    const data = novoSchema.parse(request.body);
    const user = request.user as { sub: string };

    const existente = await prisma.user.findUnique({ where: { email: data.email } });
    if (existente) return reply.status(409).send({ erro: 'E-mail já cadastrado' });

    const senhaHash = await bcrypt.hash(data.senha, 10);
    const novo = await prisma.user.create({
      data: { nome: data.nome, email: data.email, senhaHash, perfil: data.perfil },
      select: { id: true, nome: true, email: true, perfil: true, ativo: true },
    });

    await registrarAuditoria({
      userId: user.sub, acao: 'USUARIO_CRIADO',
      entidade: 'User', entidadeId: novo.id, ip: request.ip,
    });

    return reply.status(201).send({ user: novo });
  });

  // Editar (admin)
  app.put('/:id', { preHandler: [exigirPerfil('ADMIN')] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = editarSchema.parse(request.body);
    const user = request.user as { sub: string };

    const payload: any = {};
    if (data.nome) payload.nome = data.nome;
    if (data.perfil) payload.perfil = data.perfil;
    if (data.ativo !== undefined) payload.ativo = data.ativo;
    if (data.senha) payload.senhaHash = await bcrypt.hash(data.senha, 10);

    try {
      const atualizado = await prisma.user.update({
        where: { id }, data: payload,
        select: { id: true, nome: true, email: true, perfil: true, ativo: true },
      });

      await registrarAuditoria({
        userId: user.sub, acao: 'USUARIO_ATUALIZADO',
        entidade: 'User', entidadeId: id, detalhes: data, ip: request.ip,
      });

      return { user: atualizado };
    } catch {
      return reply.status(404).send({ erro: 'Usuário não encontrado' });
    }
  });
}