import { useEffect, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Toast from '../components/Toast';
import React from 'react';

interface Processo {
  id: string;
  numeroCNJ: string;
  tipoAcao: string;
  status: string;
  cliente: { id: string; nome: string; tipo: string };
  advogado: { id: string; nome: string };
  _count: { andamentos: number; prazos: number };
}

export default function Processos() {
  const [items, setItems] = useState<Processo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'sucesso' | 'erro' } | null>(null);

  async function carregar() {
    setCarregando(true);
    try {
      const params: any = { page, pageSize: 20 };
      if (q) params.q = q;
      if (status) params.status = status;
      const { data } = await api.get('/processos', { params });
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => { carregar(); }, [page, status]);

  function buscar(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    carregar();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Processos</h1>
          <p className="text-slate-500 text-sm">{total} processo(s)</p>
        </div>
        <button
          onClick={() => setModalAberto(true)}
          className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
        >
          + Novo processo
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
        <form onSubmit={buscar} className="flex flex-col md:flex-row gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="🔍 Buscar por número CNJ, tipo de ação ou cliente..."
            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Todos os status</option>
            <option value="EM_ANDAMENTO">Em andamento</option>
            <option value="SUSPENSO">Suspenso</option>
            <option value="ENCERRADO">Encerrado</option>
            <option value="ARQUIVADO">Arquivado</option>
          </select>
          <button type="submit" className="bg-slate-800 hover:bg-slate-900 text-white text-sm px-4 py-2 rounded-lg">
            Buscar
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="hidden md:table w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-left text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Nº CNJ</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Responsável</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/processos/${p.id}`} className="font-mono text-xs text-brand-600 hover:underline">
                    {p.numeroCNJ}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-700">{p.tipoAcao}</td>
                <td className="px-4 py-3 text-slate-600">
                  <Link to={`/clientes/${p.cliente.id}`} className="hover:underline">
                    {p.cliente.tipo === 'PF' ? '👤' : '🏢'} {p.cliente.nome}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{p.advogado.nome}</td>
                <td className="px-4 py-3"><Badge status={p.status} /></td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/processos/${p.id}`} className="text-brand-600 hover:underline text-xs">
                    Ver →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="md:hidden divide-y divide-slate-100">
          {items.map((p) => (
            <Link key={p.id} to={`/processos/${p.id}`} className="block p-4 hover:bg-slate-50">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-mono text-xs text-slate-600">{p.numeroCNJ}</span>
                <Badge status={p.status} />
              </div>
              <div className="font-medium text-slate-800 truncate">{p.tipoAcao}</div>
              <div className="text-xs text-slate-500 mt-1">
                {p.cliente.tipo === 'PF' ? '👤' : '🏢'} {p.cliente.nome}
              </div>
            </Link>
          ))}
        </div>

        {items.length === 0 && !carregando && (
          <div className="p-8 text-center text-slate-500 text-sm">
            Nenhum processo encontrado.
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-slate-600">
          <span>Página {page} de {totalPages}</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40">
              ‹ Anterior
            </button>
            <button disabled={page === totalPages} onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40">
              Próxima ›
            </button>
          </div>
        </div>
      )}

      <ModalNovoProcesso
        aberto={modalAberto}
        onFechar={() => setModalAberto(false)}
        onSalvo={() => {
          setModalAberto(false);
          setToast({ msg: 'Processo criado com sucesso', tipo: 'sucesso' });
          carregar();
        }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />

      {toast && <Toast mensagem={toast.msg} tipo={toast.tipo} onFechar={() => setToast(null)} />}
    </div>
  );
}

function ModalNovoProcesso({
  aberto, onFechar, onSalvo, onErro,
}: { aberto: boolean; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
  const [clientes, setClientes] = useState<any[]>([]);
  const [advogados, setAdvogados] = useState<any[]>([]);
  const [form, setForm] = useState({
    clienteId: '', advogadoId: '', numeroCNJ: '', vara: '', comarca: '',
    tipoAcao: '', valorCausa: '', distribuicao: '',
  });
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    api.get('/clientes', { params: { pageSize: 100 } }).then((r) => setClientes(r.data.items));
    api.get('/users').then((r) => setAdvogados(r.data.users));
  }, [aberto]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      await api.post('/processos', {
        ...form,
        valorCausa: form.valorCausa ? Number(form.valorCausa) : null,
        distribuicao: form.distribuicao ? new Date(form.distribuicao).toISOString() : null,
      });
      setForm({ clienteId: '', advogadoId: '', numeroCNJ: '', vara: '', comarca: '', tipoAcao: '', valorCausa: '', distribuicao: '' });
      onSalvo();
    } catch (e: any) {
      onErro(e.response?.data?.erro || 'Erro ao criar processo');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Novo processo" largura="max-w-2xl">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cliente *</label>
            <select required value={form.clienteId}
              onChange={(e) => setForm({ ...form, clienteId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
              <option value="">Selecione...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Advogado responsável *</label>
            <select required value={form.advogadoId}
              onChange={(e) => setForm({ ...form, advogadoId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
              <option value="">Selecione...</option>
              {advogados.map((u) => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Número CNJ *</label>
          <input required value={form.numeroCNJ}
            onChange={(e) => setForm({ ...form, numeroCNJ: e.target.value })}
            placeholder="0000000-00.0000.0.00.0000"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tipo de ação *</label>
          <input required value={form.tipoAcao}
            onChange={(e) => setForm({ ...form, tipoAcao: e.target.value })}
            placeholder="Ex.: Reclamação Trabalhista"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Vara</label>
            <input value={form.vara} onChange={(e) => setForm({ ...form, vara: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Comarca</label>
            <input value={form.comarca} onChange={(e) => setForm({ ...form, comarca: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Valor da causa (R$)</label>
            <input type="number" step="0.01" value={form.valorCausa}
              onChange={(e) => setForm({ ...form, valorCausa: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Data de distribuição</label>
            <input type="date" value={form.distribuicao}
              onChange={(e) => setForm({ ...form, distribuicao: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">
            Cancelar
          </button>
          <button disabled={salvando}
            className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Criar processo'}
          </button>
        </div>
      </form>
    </Modal>
  );
}