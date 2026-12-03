import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { registrarAuditoria } from '../../lib/audit.js';
import { autenticar } from '../../middlewares/auth.js';

const clienteSchema = z.object({
  tipo: z.enum(['PF', 'PJ']).default('PF'),
  nome: z.string().min(3),
  cpfCnpj: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  telefone: z.string().optional().nullable(),
  endereco: z.string().optional().nullable(),
  observacoes: z.string().optional().nullable(),
  ativo:z.boolean().default(true)
});

const listQuerySchema = z.object({
  q: z.string().optional(),
  tipo: z.enum(['PF', 'PJ']).optional(),
  ativo: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
});

// Extrai a tipagem automática do Zod
export type ClienteInput = z.input<typeof clienteSchema>;
export type ClienteProps = z.infer<typeof clienteSchema>;
 class Cliente {
  tipo: 'PF' | 'PJ';
  nome: string;
  cpfCnpj?: string | null;
  email?: string | null;
  telefone?: string | null;
  endereco?: string | null;
  observacoes?: string | null;
  ativo: boolean;

  constructor(dados: ClienteInput) {
    // Valida os dados e aplica os valores padrão ('PF' e true)
    const validado = clienteSchema.parse(dados);

    this.tipo = validado.tipo;
    this.nome = validado.nome;
    this.cpfCnpj = validado.cpfCnpj;
    this.email = validado.email;
    this.telefone = validado.telefone;
    this.endereco = validado.endereco;
    this.observacoes = validado.observacoes;
    this.ativo = validado.ativo;
  }

  // Exemplo de método útil que uma classe oferece
  isPessoaJuridica(): boolean {
    return this.tipo === 'PJ';
  }
}

export async function clientesRoutes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  // LISTAR com busca e filtros
  app.get('/', async (request) => {
    const { q, tipo, ativo, page, pageSize } = listQuerySchema.parse(request.query);

    const where: any = {};
    if (tipo) where.tipo = tipo;
    if (ativo !== undefined) where.ativo = ativo === 'true';
    if (q && q.trim()) {
      const termo = q.trim();
      const soDigitos = termo.replace(/\D/g, '');
      where.OR = [
        { nome: { contains: termo} },
        { cpfCnpj: { contains: soDigitos } },
        { cpfCnpj: { contains: termo } }, // caso esteja com máscara
        { telefone: { contains: soDigitos } },
        { telefone: { contains: termo } },
        { email: { contains: termo} },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.cliente.count({ where }),
      prisma.cliente.findMany({
        where,
        orderBy: { nome: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: { select: { processos: true, atendimentos: true } },
        },
      }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  });

  // DETALHE com relacionamentos
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const cliente = await prisma.cliente.findUnique({
      where: { id },
      include: {
        atendimentos: {
          orderBy: { data: 'desc' },
          take: 20,
          include: { user: { select: { nome: true } } },
        },
        processos: {
          orderBy: { createdAt: 'desc' },
          include: { advogado: { select: { nome: true } } },
        },
      },
    });

    if (!cliente) return reply.status(404).send({ erro: 'Cliente não encontrado' });
    return { cliente };
  });

  // CRIAR
  app.post('/', async (request, reply) => {
    const data = clienteSchema.parse(request.body);
    const _cliente: Cliente = new Cliente(data);
    const user = request.user as { sub: string };

    if (_cliente.cpfCnpj) {
      const existente = await prisma.cliente.findUnique({ where: { cpfCnpj: _cliente.cpfCnpj } });
      if (existente) return reply.status(409).send({ erro: 'CPF/CNPJ já cadastrado' });
    }

    const cliente = await prisma.cliente.create({
      data: {
        ..._cliente,
        email: _cliente.email || null,
        cpfCnpj: _cliente.cpfCnpj || null,
      },
    });

    await registrarAuditoria({
      userId: user.sub,
      acao: 'CLIENTE_CRIADO',
      entidade: 'Cliente',
      entidadeId: cliente.id,
      detalhes: { nome: cliente.nome },
      ip: request.ip,
    });

    return reply.status(201).send({ cliente });
  });

  // ATUALIZAR
  app.put('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = clienteSchema.partial().parse(request.body);
    const user = request.user as { sub: string };

    try {
      const cliente = await prisma.cliente.update({
        where: { id },
        data: {
          ...data,
          email: data.email === '' ? null : data.email,
          cpfCnpj: data.cpfCnpj === '' ? null : data.cpfCnpj,
        },
      });

      await registrarAuditoria({
        userId: user.sub,
        acao: 'CLIENTE_ATUALIZADO',
        entidade: 'Cliente',
        entidadeId: cliente.id,
        detalhes: data,
        ip: request.ip,
      });

      return { cliente };
    } catch {
      return reply.status(404).send({ erro: 'Cliente não encontrado' });
    }
  });

  // DESATIVAR (soft delete — LGPD: preserva histórico)
  app.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const user = request.user as { sub: string };

    try {
      const cliente = await prisma.cliente.update({
        where: { id },
        data: { ativo: false },
      });

      await registrarAuditoria({
        userId: user.sub,
        acao: 'CLIENTE_DESATIVADO',
        entidade: 'Cliente',
        entidadeId: cliente.id,
        ip: request.ip,
      });

      return { ok: true };
    } catch {
      return reply.status(404).send({ erro: 'Cliente não encontrado' });
    }
  });
}