import { FastifyRequest, FastifyReply } from 'fastify';

export async function autenticar(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch {
    return reply.status(401).send({ erro: 'Não autenticado' });
  }
}

export function exigirPerfil(...perfis: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.user as { perfil: string };
    if (!perfis.includes(user.perfil)) {
      return reply.status(403).send({ erro: 'Acesso negado' });
    }
  };
}