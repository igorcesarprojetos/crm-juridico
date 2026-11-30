import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const senhaHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@escritorio.com' },
    update: {},
    create: {
      nome: 'Administrador',
      email: 'admin@escritorio.com',
      senhaHash,
      perfil: 'ADMIN',
    },
  });

  const advogado = await prisma.user.upsert({
    where: { email: 'advogado@escritorio.com' },
    update: {},
    create: {
      nome: 'Dr. João Pereira',
      email: 'advogado@escritorio.com',
      senhaHash: await bcrypt.hash('adv123', 10),
      perfil: 'ADVOGADO',
    },
  });

  // Cliente de exemplo
  const cliente = await prisma.cliente.upsert({
    where: { cpfCnpj: '123.456.789-01' },
    update: {},
    create: {
      tipo: 'PF',
      nome: 'Maria Silva',
      cpfCnpj: '123.456.789-01',
      email: 'maria@exemplo.com',
      telefone: '(11) 99999-1111',
    },
  });

  // Processo de exemplo
  const processo = await prisma.processo.upsert({
    where: { numeroCNJ: '0001234-56.2026.8.26.0100' },
    update: {},
    create: {
      clienteId: cliente.id,
      advogadoId: advogado.id,
      numeroCNJ: '0001234-56.2026.8.26.0100',
      vara: '3ª Vara do Trabalho',
      comarca: 'São Paulo/SP',
      tipoAcao: 'Reclamação Trabalhista',
      valorCausa: 45000,
      distribuicao: new Date('2026-10-10'),
    },
  });

  // Prazo
  await prisma.prazo.create({
    data: {
      processoId: processo.id,
      descricao: 'Contestação',
      data: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    },
  });

  // Atendimento
  await prisma.atendimento.create({
    data: {
      clienteId: cliente.id,
      userId: advogado.id,
      tipo: 'Consulta',
      resumo: 'Primeira consulta sobre reclamação trabalhista',
      status: 'CONVERTIDO',
    },
  });


  // Compromissos de exemplo
const hoje = new Date();
for (let i = 0; i < 3; i++) {
  const data = new Date(hoje);
  data.setDate(data.getDate() + i);
  data.setHours(10 + i, 0, 0, 0);
  await prisma.compromisso.create({
    data: {
      userId: advogado.id,
      clienteId: cliente.id,
      titulo: `Reunião exemplo ${i + 1}`,
      tipo: i === 0 ? 'AUDIENCIA' : 'REUNIAO',
      data,
      duracaoMin: 60,
    },
  });
}

  console.log('✅ Seed concluído');
  console.log('👤 admin@escritorio.com / admin123');
  console.log('👤 advogado@escritorio.com / adv123');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());