const MAP: Record<string, string> = {
  NOVO: 'bg-blue-100 text-blue-700',
  EM_ANALISE: 'bg-yellow-100 text-yellow-700',
  CONVERTIDO: 'bg-green-100 text-green-700',
  ARQUIVADO: 'bg-slate-100 text-slate-600',
  EM_ANDAMENTO: 'bg-green-100 text-green-700',
  SUSPENSO: 'bg-yellow-100 text-yellow-700',
  ENCERRADO: 'bg-slate-100 text-slate-600',
};

const LABEL: Record<string, string> = {
  NOVO: 'Novo',
  EM_ANALISE: 'Em análise',
  CONVERTIDO: 'Convertido',
  ARQUIVADO: 'Arquivado',
  EM_ANDAMENTO: 'Em andamento',
  SUSPENSO: 'Suspenso',
  ENCERRADO: 'Encerrado',
};

export default function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${MAP[status] || 'bg-slate-100 text-slate-600'}`}>
      {LABEL[status] || status}
    </span>
  );
}