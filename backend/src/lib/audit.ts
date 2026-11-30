import { Prisma } from '@prisma/client';
import { prisma } from './prisma.js';

interface AuditParams {
  userId?: string;
  acao: string;
  entidade: string;
  entidadeId?: string;
  detalhes?: Record<string, unknown>;
  ip?: string;
}

export async function registrarAuditoria(params: AuditParams) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        acao: params.acao,
        entidade: params.entidade,
        entidadeId: params.entidadeId,
        //detalhes: params.detalhes ?? {},
        detalhes: toJsonValue(params.detalhes),
        ip: params.ip,
      },
    });
  } catch (err) {
    console.error('[audit] falha ao registrar log:', err);
  }
}


function toJsonValue(value: Record<string, unknown> | undefined): Prisma.InputJsonValue {
  return (value ?? {}) as Prisma.InputJsonValue;
}