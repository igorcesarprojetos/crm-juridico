import { useEffect, useState, FormEvent } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Toast from '../components/Toast';
import React from 'react';

interface Atendimento {
  id: string;
  data: string;
  tipo: string;
  resumo: string;
  status: string;
  user: { nome: string };
}

interface Processo {
  id: string;
  numeroCNJ: string;
  tipoAcao: string;
  status: string;
  advogado: { nome: string };
}

interface Cliente {
  id: string;
  tipo: 'PF' | 'PJ';
  nome: string;
  cpfCnpj: string | null;
  email: string | null;
  telefone: string | null;
  endereco: string | null;
  observacoes: string | null;
  ativo:boolean;
  atendimentos: Atendimento[];
  processos: Processo[];
}

export default function ClienteDetalhe() {
  const { id } = useParams();
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [modalAtendimento, setModalAtendimento] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'sucesso' | 'erro' } | null>(null);

  async function carregar() {
    const { data } = await api.get(`/clientes/${id}`);
    setCliente(data.cliente);
  }

  useEffect(() => { carregar(); }, [id]);

  if (!cliente) return <div className="text-slate-500">Carregando...</div>;

  return (
    <div>
      <Link to="/clientes" className="text-sm text-brand-600 hover:underline">‹ Voltar para clientes</Link>

      <a
        href={`/api/lgpd/clientes/${cliente.id}/exportar`}
        target="_blank"
        className="text-xs text-brand-600 hover:underline"
      >
        ⬇ Exportar dados (LGPD)
      </a>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 md:p-6 mt-3 mb-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              {cliente.tipo === 'PF' ? '👤' : '🏢'} {cliente.nome}
            </h1>
            <div className="text-sm text-slate-500 mt-1 space-y-0.5">
              {cliente.cpfCnpj && <div>{cliente.tipo === 'PF' ? 'CPF' : 'CNPJ'}: {cliente.cpfCnpj}</div>}
              {cliente.telefone && <div>📞 {cliente.telefone}</div>}
              {cliente.email && <div>✉️ {cliente.email}</div>}
              {cliente.endereco && <div>📍 {cliente.endereco}</div>}
              {/* {cliente.ativo && <div>📍ativo: {cliente.ativo?'Sim':'Não'}</div>} */}
              <div>📍ativo: {cliente.ativo?'Sim':'Não'}</div>
            </div>
          </div>
          <button
            onClick={() => setModalAtendimento(true)}
            className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg whitespace-nowrap"
          >
            + Novo atendimento
          </button>
        </div>
        {cliente.observacoes && (
          <div className="mt-4 p-3 bg-slate-50 rounded-lg text-sm text-slate-600">
            <strong className="text-slate-700">Observações:</strong> {cliente.observacoes}
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Atendimentos ({cliente.atendimentos.length})</h2>
          {cliente.atendimentos.length === 0 ? (
            <p className="text-sm text-slate-400">Nenhum atendimento registrado.</p>
          ) : (
            <ul className="space-y-3">
              {cliente.atendimentos.map((a) => (
                <li key={a.id} className="border-l-2 border-brand-500 pl-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge status={a.status} />
                    <span className="text-xs text-slate-500">{a.tipo}</span>
                  </div>
                  <div className="text-sm text-slate-800">{a.resumo}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {new Date(a.data).toLocaleString('pt-BR')} · {a.user.nome}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Processos ({cliente.processos.length})</h2>
          {cliente.processos.length === 0 ? (
            <p className="text-sm text-slate-400">Nenhum processo vinculado.</p>
          ) : (
            <ul className="space-y-3">
              {cliente.processos.map((p) => (
                <li key={p.id}>
                  <Link to={`/processos/${p.id}`} className="block hover:bg-slate-50 -m-2 p-2 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge status={p.status} />
                    </div>
                    <div className="text-sm font-medium text-slate-800">{p.tipoAcao}</div>
                    <div className="text-xs text-slate-500">{p.numeroCNJ}</div>
                    <div className="text-xs text-slate-400 mt-1">Resp.: {p.advogado.nome}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ModalNovoAtendimento
        aberto={modalAtendimento}
        clienteId={cliente.id}
        onFechar={() => setModalAtendimento(false)}
        onSalvo={() => {
          setModalAtendimento(false);
          setToast({ msg: 'Atendimento registrado', tipo: 'sucesso' });
          carregar();
        }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />

      {toast && <Toast mensagem={toast.msg} tipo={toast.tipo} onFechar={() => setToast(null)} />}
    </div>
  );
}

function ModalNovoAtendimento({
  aberto, clienteId, onFechar, onSalvo, onErro,
}: { aberto: boolean; clienteId: string; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
  const [tipo, setTipo] = useState('Consulta');
  const [resumo, setResumo] = useState('');
  const [status, setStatus] = useState('NOVO');
  const [salvando, setSalvando] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      await api.post('/atendimentos', { clienteId, tipo, resumo, status });
      setResumo(''); setTipo('Consulta'); setStatus('NOVO');
      onSalvo();
    } catch (e: any) {
      onErro(e.response?.data?.erro || 'Erro ao salvar atendimento');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Novo atendimento">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tipo *</label>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option>Consulta</option>
            <option>Reunião</option>
            <option>Ligação</option>
            <option>E-mail</option>
            <option>WhatsApp</option>
            <option>Outro</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Resumo *</label>
          <textarea required rows={4} value={resumo} onChange={(e) => setResumo(e.target.value)}
            placeholder="Descreva o que foi tratado..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="NOVO">Novo</option>
            <option value="EM_ANALISE">Em análise</option>
            <option value="CONVERTIDO">Convertido em processo</option>
            <option value="ARQUIVADO">Arquivado</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">
            Cancelar
          </button>
          <button disabled={salvando} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Registrar atendimento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}