import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { registrarAuditoria } from '../../lib/audit.js';
import { autenticar } from '../../middlewares/auth.js';

const atendimentoSchema = z.object({
  clienteId: z.string().min(1),
  tipo: z.string().min(1),
  resumo: z.string().min(3),
  status: z.enum(['NOVO', 'EM_ANALISE', 'CONVERTIDO', 'ARQUIVADO']).default('NOVO'),
  data: z.string().datetime().optional(),
});

const listQuerySchema = z.object({
  clienteId: z.string().optional(),
  status: z.enum(['NOVO', 'EM_ANALISE', 'CONVERTIDO', 'ARQUIVADO']).optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
});

export async function atendimentosRoutes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  // LISTAR
  app.get('/', async (request) => {
    const { clienteId, status, page, pageSize } = listQuerySchema.parse(request.query);
    const where: any = {};
    if (clienteId) where.clienteId = clienteId;
    if (status) where.status = status;

    const [total, items] = await Promise.all([
      prisma.atendimento.count({ where }),
      prisma.atendimento.findMany({
        where,
        orderBy: { data: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          cliente: { select: { id: true, nome: true, tipo: true } },
          user: { select: { id: true, nome: true } },
        },
      }),
    ]);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  });

  // CRIAR
  app.post('/', async (request, reply) => {
    const data = atendimentoSchema.parse(request.body);
    const user = request.user as { sub: string };

    const cliente = await prisma.cliente.findUnique({ where: { id: data.clienteId } });
    if (!cliente) return reply.status(404).send({ erro: 'Cliente não encontrado' });

    const atendimento = await prisma.atendimento.create({
      data: {
        clienteId: data.clienteId,
        userId: user.sub,
        tipo: data.tipo,
        resumo: data.resumo,
        status: data.status,
        ...(data.data ? { data: new Date(data.data) } : {}),
      },
      include: {
        cliente: { select: { id: true, nome: true } },
        user: { select: { id: true, nome: true } },
      },
    });

    await registrarAuditoria({
      userId: user.sub,
      acao: 'ATENDIMENTO_CRIADO',
      entidade: 'Atendimento',
      entidadeId: atendimento.id,
      detalhes: { clienteId: data.clienteId, tipo: data.tipo },
      ip: request.ip,
    });

    return reply.status(201).send({ atendimento });
  });

  // ATUALIZAR (inclui mudança de status)
  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = atendimentoSchema.partial().parse(request.body);
    const user = request.user as { sub: string };

    try {
      const atendimento = await prisma.atendimento.update({
        where: { id },
        data: {
          ...(data.tipo && { tipo: data.tipo }),
          ...(data.resumo && { resumo: data.resumo }),
          ...(data.status && { status: data.status }),
          ...(data.data && { data: new Date(data.data) }),
        },
        include: { cliente: { select: { id: true, nome: true } } },
      });

      await registrarAuditoria({
        userId: user.sub,
        acao: data.status ? 'ATENDIMENTO_STATUS_ALTERADO' : 'ATENDIMENTO_ATUALIZADO',
        entidade: 'Atendimento',
        entidadeId: atendimento.id,
        detalhes: data,
        ip: request.ip,
      });

      return { atendimento };
    } catch {
      return reply.status(404).send({ erro: 'Atendimento não encontrado' });
    }
  });
}