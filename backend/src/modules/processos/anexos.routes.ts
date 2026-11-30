import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { pipeline } from 'stream/promises';
import { createWriteStream, mkdirSync, existsSync, unlinkSync } from 'fs';
import { join, extname } from 'path';
import { randomUUID } from 'crypto';
import { prisma } from '../../lib/prisma.js';
import { autenticar } from '../../middlewares/auth.js';

const UPLOAD_DIR = join(process.cwd(), 'uploads');
if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });

const TIPOS_PERMITIDOS = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.txt'];
const TAMANHO_MAX = 10 * 1024 * 1024; // 10MB

export async function anexosRoutes(app: FastifyInstance) {
  app.addHook('preHandler', autenticar);

  // LISTAR anexos de um processo
  app.get('/processo/:processoId', async (request) => {
    const { processoId } = request.params as { processoId: string };
    const anexos = await prisma.anexo.findMany({
      where: { processoId },
      orderBy: { createdAt: 'desc' },
    });
    return { anexos };
  });

  // UPLOAD
  app.post('/processo/:processoId', async (request, reply) => {
    const { processoId } = request.params as { processoId: string };

    const processo = await prisma.processo.findUnique({ where: { id: processoId } });
    if (!processo) return reply.status(404).send({ erro: 'Processo não encontrado' });

    const data = await request.file();
    if (!data) return reply.status(400).send({ erro: 'Arquivo não enviado' });

    const ext = extname(data.filename).toLowerCase();
    if (!TIPOS_PERMITIDOS.includes(ext)) {
      return reply.status(400).send({ erro: `Tipo não permitido. Use: ${TIPOS_PERMITIDOS.join(', ')}` });
    }

    const nomeInterno = `${randomUUID()}${ext}`;
    const caminho = join(UPLOAD_DIR, nomeInterno);

    let bytes = 0;
    try {
      await pipeline(
        data.file,
        async function* (source) {
          for await (const chunk of source) {
            bytes += chunk.length;
            if (bytes > TAMANHO_MAX) throw new Error('ARQUIVO_GRANDE');
            yield chunk;
          }
        },
        createWriteStream(caminho)
      );
    } catch (e: any) {
      if (existsSync(caminho)) unlinkSync(caminho);
      if (e.message === 'ARQUIVO_GRANDE') return reply.status(413).send({ erro: 'Arquivo acima de 10MB' });
      return reply.status(500).send({ erro: 'Falha ao salvar arquivo' });
    }

    const anexo = await prisma.anexo.create({
      data: {
        processoId,
        nomeOriginal: data.filename,
        nomeInterno,
        mimeType: data.mimetype,
        tamanho: bytes,
      },
    });

    return reply.status(201).send({ anexo });
  });

  // DOWNLOAD
  app.get('/:id/download', async (request, reply) => {
    const { id } = request.params as { id: string };
    const anexo = await prisma.anexo.findUnique({ where: { id } });
    if (!anexo) return reply.status(404).send({ erro: 'Anexo não encontrado' });

    const caminho = join(UPLOAD_DIR, anexo.nomeInterno);
    if (!existsSync(caminho)) return reply.status(404).send({ erro: 'Arquivo não encontrado no servidor' });

    return reply
      .header('Content-Type', anexo.mimeType)
      .header('Content-Disposition', `attachment; filename="${anexo.nomeOriginal}"`)
      .send(require('fs').createReadStream(caminho));
  });

  // EXCLUIR
  app.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const anexo = await prisma.anexo.findUnique({ where: { id } });
    if (!anexo) return reply.status(404).send({ erro: 'Anexo não encontrado' });

    const caminho = join(UPLOAD_DIR, anexo.nomeInterno);
    if (existsSync(caminho)) unlinkSync(caminho);
    await prisma.anexo.delete({ where: { id } });
    return { ok: true };
  });
}