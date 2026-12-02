import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import React from 'react';

interface DashboardData {
  kpis: {
    atendimentosHoje: number; processosAtivos: number;
    prazosProximos: number; totalClientes: number; compromissosHoje: number;
  };
  prazosProximos: Array<{ id: string; descricao: string; data: string; processo: { numeroCNJ: string; tipoAcao: string } }>;
  atendimentosRecentes: Array<{ id: string; tipo: string; resumo: string; data: string; cliente: { nome: string } }>;
  graficos: {
    processosPorStatus: Array<{ status: string; total: number }>;
    atendimentosPorStatus: Array<{ status: string; total: number }>;
  };
}

function corPrazo(data: string) {
  const dias = Math.ceil((new Date(data).getTime() - Date.now()) / 86400000);
  if (dias <= 2) return 'bg-red-500';
  if (dias <= 5) return 'bg-yellow-500';
  return 'bg-green-500';
}

const COR_STATUS: Record<string, string> = {
  EM_ANDAMENTO: 'bg-green-500', SUSPENSO: 'bg-yellow-500',
  ENCERRADO: 'bg-slate-400', ARQUIVADO: 'bg-slate-300',
  NOVO: 'bg-blue-500', EM_ANALISE: 'bg-yellow-500',
  CONVERTIDO: 'bg-green-500',
};
const LABEL_STATUS: Record<string, string> = {
  EM_ANDAMENTO: 'Em andamento', SUSPENSO: 'Suspenso', ENCERRADO: 'Encerrado', ARQUIVADO: 'Arquivado',
  NOVO: 'Novo', EM_ANALISE: 'Em análise', CONVERTIDO: 'Convertido',
};

function BarraSimples({ dados }: { dados: Array<{ status: string; total: number }> }) {
  const total = dados.reduce((s, d) => s + d.total, 0);
  if (total === 0) return <p className="text-sm text-slate-400">Sem dados</p>;
  return (
    <div>
      <div className="flex h-3 rounded-full overflow-hidden bg-slate-100">
        {dados.map((d) => (
          <div key={d.status} className={COR_STATUS[d.status] || 'bg-slate-400'}
            style={{ width: `${(d.total / total) * 100}%` }} title={`${LABEL_STATUS[d.status]}: ${d.total}`} />
        ))}
      </div>
      <ul className="mt-3 space-y-1 text-xs text-slate-600">
        {dados.map((d) => (
          <li key={d.status} className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-sm ${COR_STATUS[d.status] || 'bg-slate-400'}`} />
            <span className="flex-1">{LABEL_STATUS[d.status] || d.status}</span>
            <span className="font-medium">{d.total}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api.get('/dashboard/resumo')
      .then((r) => setData(r.data))
      .catch(() => setErro('Não foi possível carregar o dashboard.'));
  }, []);

  if (erro) return <div className="p-4 bg-red-50 text-red-700 rounded-lg">{erro}</div>;
  if (!data) return <div className="text-slate-500">Carregando...</div>;

  const cards = [
    { label: 'Atendimentos hoje', valor: data.kpis.atendimentosHoje, icon: '💬' },
    { label: 'Compromissos hoje', valor: data.kpis.compromissosHoje, icon: '📅' },
    { label: 'Processos ativos', valor: data.kpis.processosAtivos, icon: '📁' },
    { label: 'Prazos próximos (7d)', valor: data.kpis.prazosProximos, icon: '⏰' },
    { label: 'Clientes ativos', valor: data.kpis.totalClientes, icon: '👥' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-1">Bem-vindo, {user?.nome}!</h1>
      <p className="text-slate-500 mb-6">Aqui está o resumo do seu escritório</p>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-xl p-4 shadow-sm border border-slate-200">
            <div className="text-xl mb-1">{c.icon}</div>
            <div className="text-2xl font-bold text-slate-800">{c.valor}</div>
            <div className="text-xs text-slate-500 mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h2 className="font-semibold text-slate-800 mb-4">Processos por status</h2>
          <BarraSimples dados={data.graficos.processosPorStatus} />
        </section>
        <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h2 className="font-semibold text-slate-800 mb-4">Atendimentos por status</h2>
          <BarraSimples dados={data.graficos.atendimentosPorStatus} />
        </section>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h2 className="font-semibold text-slate-800 mb-4">Prazos próximos</h2>
          {data.prazosProximos.length === 0 && <p className="text-sm text-slate-400">Nenhum prazo nos próximos 7 dias.</p>}
          <ul className="space-y-3">
            {data.prazosProximos.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${corPrazo(p.data)}`} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800 truncate">{p.descricao}</div>
                  <div className="text-xs text-slate-500 truncate">{p.processo.numeroCNJ} · {p.processo.tipoAcao}</div>
                </div>
                <div className="text-xs text-slate-500 whitespace-nowrap">
                  {new Date(p.data).toLocaleDateString('pt-BR')}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
          <h2 className="font-semibold text-slate-800 mb-4">Atendimentos recentes</h2>
          {data.atendimentosRecentes.length === 0 && <p className="text-sm text-slate-400">Nenhum atendimento registrado.</p>}
          <ul className="space-y-3">
            {data.atendimentosRecentes.map((a) => (
              <li key={a.id} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {a.cliente.nome.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800 truncate">{a.cliente.nome}</div>
                  <div className="text-xs text-slate-500 truncate">{a.resumo}</div>
                </div>
                <div className="text-xs text-slate-500 whitespace-nowrap">
                  {new Date(a.data).toLocaleDateString('pt-BR')}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}