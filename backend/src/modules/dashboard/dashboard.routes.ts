import { FastifyInstance } from 'fastify';
import { prisma } from '../../lib/prisma.js';
import { autenticar } from '../../middlewares/auth.js';

export async function dashboardRoutes(app: FastifyInstance) {
  app.get('/resumo', { preHandler: [autenticar] }, async () => {
    const agora = new Date();
    const inicioDia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const fimDia = new Date(inicioDia); fimDia.setDate(fimDia.getDate() + 1);
    const em7dias = new Date(inicioDia); em7dias.setDate(em7dias.getDate() + 7);

    const [
      atendimentosHoje, processosAtivos, prazosProximos, totalClientes,
      processosPorStatus, atendimentosPorStatus, compromissosHoje,
    ] = await Promise.all([
      prisma.atendimento.count({ where: { data: { gte: inicioDia, lt: fimDia } } }),
      prisma.processo.count({ where: { status: 'EM_ANDAMENTO' } }),
      prisma.prazo.findMany({
        where: { concluido: false, data: { gte: inicioDia, lte: em7dias } },
        orderBy: { data: 'asc' }, take: 5,
        include: { processo: { select: { numeroCNJ: true, tipoAcao: true } } },
      }),
      prisma.cliente.count({ where: { ativo: true } }),
      prisma.processo.groupBy({ by: ['status'], _count: true }),
      prisma.atendimento.groupBy({ by: ['status'], _count: true }),
      prisma.compromisso.count({ where: { data: { gte: inicioDia, lt: fimDia }, concluido: false } }),
    ]);

    const atendimentosRecentes = await prisma.atendimento.findMany({
      orderBy: { data: 'desc' }, take: 5,
      include: { cliente: { select: { nome: true } } },
    });

    return {
      kpis: {
        atendimentosHoje,
        processosAtivos,
        prazosProximos: prazosProximos.length,
        totalClientes,
        compromissosHoje,
      },
      prazosProximos,
      atendimentosRecentes,
      graficos: {
        processosPorStatus: processosPorStatus.map((g) => ({ status: g.status, total: g._count })),
        atendimentosPorStatus: atendimentosPorStatus.map((g) => ({ status: g.status, total: g._count })),
      },
    };
  });
}