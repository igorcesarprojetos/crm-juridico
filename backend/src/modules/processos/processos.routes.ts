import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { registrarAuditoria } from '../../lib/audit.js';
import { autenticar } from '../../middlewares/auth.js';

const processoSchema = z.object({
  clienteId: z.string().min(1),
  advogadoId: z.string().min(1),
  numeroCNJ: z.string().min(10),
  vara: z.string().optional().nullable(),
  comarca: z.string().optional().nullable(),
  tipoAcao: z.string().min(2),
  status: z.enum(['EM_ANDAMENTO', 'SUSPENSO', 'ENCERRADO', 'ARQUIVADO']).default('EM_ANDAMENTO'),
  valorCausa: z.coerce.number().optional().nullable(),
  distribuicao: z.string().optional().nullable(),
});

const listQuerySchema = z.object({
  q: z.string().optional(),
  status: z.enum(['EM_ANDAMENTO', 'SUSPENSO', 'ENCERRADO', 'ARQUIVADO']).optional(),
  clienteId: z.string().optional(),
  advogadoId: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
});

export async function processosRoutes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  // LISTAR
  app.get('/', async (request) => {
    const { q, status, clienteId, advogadoId, page, pageSize } = listQuerySchema.parse(request.query);
    const where: any = {};
    if (status) where.status = status;
    if (clienteId) where.clienteId = clienteId;
    if (advogadoId) where.advogadoId = advogadoId;
    if (q && q.trim()) {
      where.OR = [
        { numeroCNJ: { contains: q.trim() } },
        { tipoAcao: { contains: q.trim(), mode: 'insensitive' } },
        { cliente: { nome: { contains: q.trim(), mode: 'insensitive' } } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.processo.count({ where }),
      prisma.processo.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          cliente: { select: { id: true, nome: true, tipo: true } },
          advogado: { select: { id: true, nome: true } },
          _count: { select: { andamentos: true, prazos: true } },
        },
      }),
    ]);

    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  });

  // DETALHE completo
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const processo = await prisma.processo.findUnique({
      where: { id },
      include: {
        cliente: { select: { id: true, nome: true, tipo: true, telefone: true, email: true } },
        advogado: { select: { id: true, nome: true } },
        andamentos: {
          orderBy: { data: 'desc' },
          include: { user: { select: { nome: true } } },
        },
        prazos: { orderBy: { data: 'asc' } },
      },
    });

    if (!processo) return reply.status(404).send({ erro: 'Processo não encontrado' });
    return { processo };
  });

  // CRIAR
  app.post('/', async (request, reply) => {
    const data = processoSchema.parse(request.body);
    const user = request.user as { sub: string };

    const existente = await prisma.processo.findUnique({ where: { numeroCNJ: data.numeroCNJ } });
    if (existente) return reply.status(409).send({ erro: 'Número CNJ já cadastrado' });

    const processo = await prisma.processo.create({
      data: {
        clienteId: data.clienteId,
        advogadoId: data.advogadoId,
        numeroCNJ: data.numeroCNJ,
        vara: data.vara || null,
        comarca: data.comarca || null,
        tipoAcao: data.tipoAcao,
        status: data.status,
        valorCausa: data.valorCausa ?? null,
        distribuicao: data.distribuicao ? new Date(data.distribuicao) : null,
      },
      include: { cliente: { select: { nome: true } } },
    });

    await registrarAuditoria({
      userId: user.sub,
      acao: 'PROCESSO_CRIADO',
      entidade: 'Processo',
      entidadeId: processo.id,
      detalhes: { numeroCNJ: processo.numeroCNJ },
      ip: request.ip,
    });

    return reply.status(201).send({ processo });
  });

  // ATUALIZAR
  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = processoSchema.partial().parse(request.body);
    const user = request.user as { sub: string };

    try {
      const processo = await prisma.processo.update({
        where: { id },
        data: {
          ...(data.tipoAcao && { tipoAcao: data.tipoAcao }),
          ...(data.status && { status: data.status }),
          ...(data.vara !== undefined && { vara: data.vara }),
          ...(data.comarca !== undefined && { comarca: data.comarca }),
          ...(data.valorCausa !== undefined && { valorCausa: data.valorCausa }),
          ...(data.distribuicao !== undefined && {
            distribuicao: data.distribuicao ? new Date(data.distribuicao) : null,
          }),
        },
      });

      await registrarAuditoria({
        userId: user.sub,
        acao: 'PROCESSO_ATUALIZADO',
        entidade: 'Processo',
        entidadeId: processo.id,
        detalhes: data,
        ip: request.ip,
      });

      return { processo };
    } catch {
      return reply.status(404).send({ erro: 'Processo não encontrado' });
    }
  });

  // DELETAR (arquivar — LGPD preserva histórico)
  app.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const user = request.user as { sub: string };

    try {
      await prisma.processo.update({ where: { id }, data: { status: 'ARQUIVADO' } });
      await registrarAuditoria({
        userId: user.sub,
        acao: 'PROCESSO_ARQUIVADO',
        entidade: 'Processo',
        entidadeId: id,
        ip: request.ip,
      });
      return { ok: true };
    } catch {
      return reply.status(404).send({ erro: 'Processo não encontrado' });
    }
  });

  // ==================== ANDAMENTOS ====================
  app.post('/:id/andamentos', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = z.object({ descricao: z.string().min(3), data: z.string().datetime().optional() }).parse(request.body);
    const user = request.user as { sub: string };

    const processo = await prisma.processo.findUnique({ where: { id } });
    if (!processo) return reply.status(404).send({ erro: 'Processo não encontrado' });

    const andamento = await prisma.andamento.create({
      data: {
        processoId: id,
        userId: user.sub,
        descricao: body.descricao,
        ...(body.data && { data: new Date(body.data) }),
      },
      include: { user: { select: { nome: true } } },
    });

    await registrarAuditoria({
      userId: user.sub,
      acao: 'ANDAMENTO_CRIADO',
      entidade: 'Andamento',
      entidadeId: andamento.id,
      detalhes: { processoId: id },
      ip: request.ip,
    });

    return reply.status(201).send({ andamento });
  });

  app.delete('/:id/andamentos/:andamentoId', async (request, reply) => {
    const { andamentoId } = request.params as { id: string; andamentoId: string };
    const user = request.user as { sub: string };
    try {
      await prisma.andamento.delete({ where: { id: andamentoId } });
      await registrarAuditoria({
        userId: user.sub,
        acao: 'ANDAMENTO_EXCLUIDO',
        entidade: 'Andamento',
        entidadeId: andamentoId,
        ip: request.ip,
      });
      return { ok: true };
    } catch {
      return reply.status(404).send({ erro: 'Andamento não encontrado' });
    }
  });

  // ==================== PRAZOS ====================
  app.post('/:id/prazos', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = z.object({
      descricao: z.string().min(2),
      data: z.string().datetime(),
    }).parse(request.body);
    const user = request.user as { sub: string };

    const prazo = await prisma.prazo.create({
      data: { processoId: id, descricao: body.descricao, data: new Date(body.data) },
    });

    await registrarAuditoria({
      userId: user.sub,
      acao: 'PRAZO_CRIADO',
      entidade: 'Prazo',
      entidadeId: prazo.id,
      detalhes: { processoId: id },
      ip: request.ip,
    });

    return reply.status(201).send({ prazo });
  });

  app.patch('/prazos/:prazoId/concluir', async (request, reply) => {
    const { prazoId } = request.params as { prazoId: string };
    const user = request.user as { sub: string };

    try {
      const prazo = await prisma.prazo.update({
        where: { id: prazoId },
        data: { concluido: true },
      });
      await registrarAuditoria({
        userId: user.sub,
        acao: 'PRAZO_CONCLUIDO',
        entidade: 'Prazo',
        entidadeId: prazoId,
        ip: request.ip,
      });
      return { prazo };
    } catch {
      return reply.status(404).send({ erro: 'Prazo não encontrado' });
    }
  });

  app.delete('/prazos/:prazoId', async (request, reply) => {
    const { prazoId } = request.params as { prazoId: string };
    try {
      await prisma.prazo.delete({ where: { id: prazoId } });
      return { ok: true };
    } catch {
      return reply.status(404).send({ erro: 'Prazo não encontrado' });
    }
  });
}