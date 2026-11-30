import { FastifyInstance } from 'fastify';
import { prisma } from '../../lib/prisma.js';
import { registrarAuditoria } from '../../lib/audit.js';
import { autenticar, exigirPerfil } from '../../middlewares/auth.js';

export async function lgpdRoutes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  // PORTABILIDADE — exporta todos os dados de um cliente (LGPD Art. 18, V)
  app.get('/clientes/:id/exportar', { preHandler: [exigirPerfil('ADMIN', 'ADVOGADO')] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const user = request.user as { sub: string };

    const cliente = await prisma.cliente.findUnique({
      where: { id },
      include: {
        atendimentos: { include: { user: { select: { nome: true } } } },
        processos: {
          include: {
            advogado: { select: { nome: true } },
            andamentos: { include: { user: { select: { nome: true } } } },
            prazos: true,
          },
        },
      },
    });

    if (!cliente) return reply.status(404).send({ erro: 'Cliente não encontrado' });

    await registrarAuditoria({
      userId: user.sub, acao: 'LGPD_EXPORTACAO_DADOS',
      entidade: 'Cliente', entidadeId: id, ip: request.ip,
    });

    return reply
      .header('Content-Type', 'application/json')
      .header('Content-Disposition', `attachment; filename="cliente-${cliente.id}.json"`)
      .send(JSON.stringify({
        exportadoEm: new Date().toISOString(),
        baseLegal: 'LGPD Art. 18, V — portabilidade de dados',
        cliente,
      }, null, 2));
  });

  // ANONIMIZAÇÃO (LGPD Art. 18, VI — eliminação)
  app.delete('/clientes/:id/anonimizar', { preHandler: [exigirPerfil('ADMIN')] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const user = request.user as { sub: string };

    const cliente = await prisma.cliente.findUnique({ where: { id } });
    if (!cliente) return reply.status(404).send({ erro: 'Cliente não encontrado' });

    await prisma.cliente.update({
      where: { id },
      data: {
        nome: `[ANONIMIZADO ${id.slice(0, 8)}]`,
        cpfCnpj: null,
        email: null,
        telefone: null,
        endereco: null,
        observacoes: 'Dados anonimizados a pedido do titular (LGPD)',
        ativo: false,
      },
    });

    await registrarAuditoria({
      userId: user.sub, acao: 'LGPD_ANONIMIZACAO',
      entidade: 'Cliente', entidadeId: id,
      detalhes: { motivo: 'direito ao esquecimento' }, ip: request.ip,
    });

    return { ok: true };
  });

  // Consulta de logs de auditoria (admin)
  app.get('/auditoria', { preHandler: [exigirPerfil('ADMIN')] }, async (request) => {
    const { page = '1', pageSize = '50' } = request.query as any;
    const skip = (Number(page) - 1) * Number(pageSize);

    const [total, items] = await Promise.all([
      prisma.auditLog.count(),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip, take: Number(pageSize),
        include: { user: { select: { nome: true } } },
      }),
    ]);

    return { items, total, page: Number(page), pageSize: Number(pageSize) };
  });
}