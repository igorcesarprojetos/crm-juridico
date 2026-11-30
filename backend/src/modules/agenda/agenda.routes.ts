import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { registrarAuditoria } from '../../lib/audit.js';
import { autenticar } from '../../middlewares/auth.js';

const compromissoSchema = z.object({
  titulo: z.string().min(2),
  descricao: z.string().optional().nullable(),
  data: z.string().datetime(),
  duracaoMin: z.coerce.number().min(15).max(480).default(60),
  tipo: z.enum(['REUNIAO', 'AUDIENCIA', 'PRAZO', 'OUTRO']).default('REUNIAO'),
  clienteId: z.string().optional().nullable(),
  processoId: z.string().optional().nullable(),
});

const rangeSchema = z.object({
  inicio: z.string().datetime(),
  fim: z.string().datetime(),
});

export async function agendaRoutes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  // Eventos num intervalo (prazos + compromissos)
  app.get('/', async (request) => {
    const { inicio, fim } = rangeSchema.parse(request.query);
    const inicioDate = new Date(inicio);
    const fimDate = new Date(fim);

    const [prazos, compromissos] = await Promise.all([
      prisma.prazo.findMany({
        where: { data: { gte: inicioDate, lte: fimDate } },
        include: { processo: { select: { id: true, numeroCNJ: true, tipoAcao: true } } },
        orderBy: { data: 'asc' },
      }),
      prisma.compromisso.findMany({
        where: { data: { gte: inicioDate, lte: fimDate } },
        include: {
          cliente: { select: { id: true, nome: true } },
          processo: { select: { id: true, numeroCNJ: true } },
          user: { select: { nome: true } },
        },
        orderBy: { data: 'asc' },
      }),
    ]);

    const eventos = [
      ...prazos.map((p) => ({
        id: p.id,
        tipo: 'PRAZO',
        titulo: p.descricao,
        data: p.data,
        concluido: p.concluido,
        processo: p.processo,
        origem: 'prazo',
      })),
      ...compromissos.map((c) => ({
        id: c.id,
        tipo: c.tipo,
        titulo: c.titulo,
        descricao: c.descricao,
        data: c.data,
        duracaoMin: c.duracaoMin,
        concluido: c.concluido,
        cliente: c.cliente,
        processo: c.processo,
        responsavel: c.user.nome,
        origem: 'compromisso',
      })),
    ].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());

    return { eventos };
  });

  // Criar compromisso
  app.post('/', async (request, reply) => {
    const data = compromissoSchema.parse(request.body);
    const user = request.user as { sub: string };

    const compromisso = await prisma.compromisso.create({
      data: {
        userId: user.sub,
        titulo: data.titulo,
        descricao: data.descricao,
        data: new Date(data.data),
        duracaoMin: data.duracaoMin,
        tipo: data.tipo,
        clienteId: data.clienteId || null,
        processoId: data.processoId || null,
      },
      include: { cliente: { select: { nome: true } }, processo: { select: { numeroCNJ: true } } },
    });

    await registrarAuditoria({
      userId: user.sub,
      acao: 'COMPROMISSO_CRIADO',
      entidade: 'Compromisso',
      entidadeId: compromisso.id,
      ip: request.ip,
    });

    return reply.status(201).send({ compromisso });
  });

  // Atualizar
  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = compromissoSchema.partial().parse(request.body);
    const user = request.user as { sub: string };

    try {
      const compromisso = await prisma.compromisso.update({
        where: { id },
        data: {
          ...(data.titulo && { titulo: data.titulo }),
          ...(data.descricao !== undefined && { descricao: data.descricao }),
          ...(data.data && { data: new Date(data.data) }),
          ...(data.duracaoMin && { duracaoMin: data.duracaoMin }),
          ...(data.tipo && { tipo: data.tipo }),
          ...(data.clienteId !== undefined && { clienteId: data.clienteId }),
          ...(data.processoId !== undefined && { processoId: data.processoId }),
        },
      });

      await registrarAuditoria({
        userId: user.sub,
        acao: 'COMPROMISSO_ATUALIZADO',
        entidade: 'Compromisso',
        entidadeId: id,
        ip: request.ip,
      });

      return { compromisso };
    } catch {
      return reply.status(404).send({ erro: 'Compromisso não encontrado' });
    }
  });

  app.patch('/:id/concluir', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const compromisso = await prisma.compromisso.update({
        where: { id },
        data: { concluido: true },
      });
      return { compromisso };
    } catch {
      return reply.status(404).send({ erro: 'Compromisso não encontrado' });
    }
  });

  app.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      await prisma.compromisso.delete({ where: { id } });
      return { ok: true };
    } catch {
      return reply.status(404).send({ erro: 'Compromisso não encontrado' });
    }
  });
}