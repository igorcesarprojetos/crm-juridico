import { useEffect, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Toast from '../components/Toast';
import React from 'react';

interface Evento {
  id: string;
  tipo: string;
  titulo: string;
  descricao?: string;
  data: string;
  concluido: boolean;
  origem: 'prazo' | 'compromisso';
  processo?: { id?: string; numeroCNJ: string; tipoAcao?: string };
  cliente?: { id: string; nome: string };
  responsavel?: string;
}

type Visao = 'dia' | 'semana' | 'mes';

function inicioDoDia(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

function inicioSemana(d: Date) {
  const x = inicioDoDia(d);
  x.setDate(x.getDate() - x.getDay()); // domingo
  return x;
}

function addDias(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

export default function Agenda() {
  const [visao, setVisao] = useState<Visao>('semana');
  const [ref, setRef] = useState(new Date());
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [modalAberto, setModalAberto] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'sucesso' | 'erro' } | null>(null);

  function calcularRange(): { inicio: Date; fim: Date } {
    if (visao === 'dia') {
      const inicio = inicioDoDia(ref);
      return { inicio, fim: addDias(inicio, 1) };
    }
    if (visao === 'semana') {
      const inicio = inicioSemana(ref);
      return { inicio, fim: addDias(inicio, 7) };
    }
    // mes
    const inicio = new Date(ref.getFullYear(), ref.getMonth(), 1);
    const fim = new Date(ref.getFullYear(), ref.getMonth() + 1, 1);
    return { inicio, fim };
  }

  async function carregar() {
    const { inicio, fim } = calcularRange();
    const { data } = await api.get('/agenda', {
      params: { inicio: inicio.toISOString(), fim: fim.toISOString() },
    });
    setEventos(data.eventos);
  }

  useEffect(() => { carregar(); }, [visao, ref]);

  function navegar(dir: -1 | 1) {
    const novo = new Date(ref);
    if (visao === 'dia') novo.setDate(novo.getDate() + dir);
    else if (visao === 'semana') novo.setDate(novo.getDate() + 7 * dir);
    else novo.setMonth(novo.getMonth() + dir);
    setRef(novo);
  }

  function titulo() {
    if (visao === 'dia') return ref.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
    if (visao === 'semana') {
      const ini = inicioSemana(ref);
      const fim = addDias(ini, 6);
      return `${ini.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} — ${fim.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`;
    }
    return ref.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }

  function eventosDoDia(d: Date) {
    const ini = inicioDoDia(d).getTime();
    const fim = addDias(inicioDoDia(d), 1).getTime();
    return eventos.filter((e) => {
      const t = new Date(e.data).getTime();
      return t >= ini && t < fim;
    });
  }

  async function concluir(e: Evento) {
    if (e.origem === 'prazo') {
      await api.patch(`/processos/prazos/${e.id}/concluir`);
    } else {
      await api.patch(`/agenda/${e.id}/concluir`);
    }
    carregar();
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Agenda</h1>
          <p className="text-slate-500 text-sm capitalize">{titulo()}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-lg border border-slate-300 overflow-hidden text-sm">
            {(['dia', 'semana', 'mes'] as Visao[]).map((v) => (
              <button key={v} onClick={() => setVisao(v)}
                className={`px-3 py-1.5 capitalize ${visao === v ? 'bg-brand-600 text-white' : 'bg-white text-slate-700'}`}>
                {v === 'mes' ? 'mês' : v}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            <button onClick={() => navegar(-1)} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm">‹</button>
            <button onClick={() => setRef(new Date())} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm">Hoje</button>
            <button onClick={() => navegar(1)} className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm">›</button>
          </div>
          <button onClick={() => setModalAberto(true)}
            className="bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-1.5 rounded-lg">
            + Compromisso
          </button>
        </div>
      </div>

      {visao === 'dia' && <VisaoDia data={ref} eventos={eventosDoDia(ref)} onConcluir={concluir} />}
      {visao === 'semana' && <VisaoSemana ref_={ref} eventosDoDia={eventosDoDia} onConcluir={concluir} />}
      {visao === 'mes' && <VisaoMes ref_={ref} eventosDoDia={eventosDoDia} />}

      <ModalNovoCompromisso
        aberto={modalAberto}
        onFechar={() => setModalAberto(false)}
        onSalvo={() => { setModalAberto(false); setToast({ msg: 'Compromisso criado', tipo: 'sucesso' }); carregar(); }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />
      {toast && <Toast mensagem={toast.msg} tipo={toast.tipo} onFechar={() => setToast(null)} />}
    </div>
  );
}

function ItemEvento({ e, onConcluir }: { e: Evento; onConcluir: (e: Evento) => void }) {
  const cor = e.concluido ? 'bg-slate-100 text-slate-400 line-through'
    : e.tipo === 'AUDIENCIA' ? 'bg-purple-50 border-purple-300 text-purple-800'
    : e.tipo === 'PRAZO' ? 'bg-red-50 border-red-300 text-red-800'
    : e.tipo === 'REUNIAO' ? 'bg-blue-50 border-blue-300 text-blue-800'
    : 'bg-slate-50 border-slate-300 text-slate-700';

  return (
    <div className={`border-l-4 ${cor} rounded-r px-2 py-1 text-xs`}>
      <div className="font-medium truncate">
        {new Date(e.data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {e.titulo}
      </div>
      {(e.cliente || e.processo) && (
        <div className="text-[10px] opacity-80 truncate">
          {e.cliente?.nome || e.processo?.numeroCNJ}
        </div>
      )}
      {!e.concluido && (
        <button onClick={() => onConcluir(e)} className="text-[10px] underline mt-0.5">✓ concluir</button>
      )}
    </div>
  );
}

function VisaoDia({ data, eventos, onConcluir }: { data: Date; eventos: Evento[]; onConcluir: (e: Evento) => void }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
      {eventos.length === 0 ? (
        <p className="text-sm text-slate-400">Nenhum evento neste dia.</p>
      ) : (
        <ul className="space-y-2">
          {eventos.map((e) => (
            <li key={`${e.origem}-${e.id}`}>
              <div className="flex items-start gap-3">
                <div className="text-sm font-mono text-slate-500 w-14">
                  {new Date(e.data).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-slate-800">{e.titulo}</div>
                  {e.descricao && <div className="text-sm text-slate-500">{e.descricao}</div>}
                  {e.processo && (
                    <div className="text-xs text-slate-500 mt-0.5">
                      📁 {e.processo.numeroCNJ}
                      {e.processo.id && <Link to={`/processos/${e.processo.id}`} className="text-brand-600 ml-2 hover:underline">ver</Link>}
                    </div>
                  )}
                  {e.cliente && (
                    <div className="text-xs text-slate-500">👤 {e.cliente.nome}</div>
                  )}
                </div>
                {!e.concluido ? (
                  <button onClick={() => onConcluir(e)} className="text-xs text-brand-600 hover:underline">✓ Concluir</button>
                ) : <Badge status="CONVERTIDO" />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function VisaoSemana({ ref_, eventosDoDia, onConcluir }: {
  ref_: Date; eventosDoDia: (d: Date) => Evento[]; onConcluir: (e: Evento) => void;
}) {
  const ini = inicioSemana(ref_);
  const dias = Array.from({ length: 7 }, (_, i) => addDias(ini, i));
  const hoje = inicioDoDia(new Date()).getTime();

  return (
    <div className="grid grid-cols-7 gap-1 md:gap-2">
      {dias.map((d) => {
        const evs = eventosDoDia(d);
        const ehHoje = inicioDoDia(d).getTime() === hoje;
        return (
          <div key={d.toISOString()}
            className={`bg-white rounded-lg border p-1.5 md:p-2 min-h-[110px] ${ehHoje ? 'border-brand-500 ring-1 ring-brand-200' : 'border-slate-200'}`}>
            <div className="text-[10px] md:text-xs text-slate-500 uppercase">
              {d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3)}
            </div>
            <div className={`text-sm font-bold mb-1 ${ehHoje ? 'text-brand-600' : 'text-slate-800'}`}>
              {d.getDate()}
            </div>
            <div className="space-y-1">
              {evs.map((e) => <ItemEvento key={`${e.origem}-${e.id}`} e={e} onConcluir={onConcluir} />)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function VisaoMes({ ref_, eventosDoDia }: { ref_: Date; eventosDoDia: (d: Date) => Evento[] }) {
  const inicioMes = new Date(ref_.getFullYear(), ref_.getMonth(), 1);
  const inicioGrid = inicioSemana(inicioMes);
  const dias = Array.from({ length: 42 }, (_, i) => addDias(inicioGrid, i));
  const hoje = inicioDoDia(new Date()).getTime();
  const mesAtual = ref_.getMonth();

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-2">
      <div className="grid grid-cols-7 text-center text-[10px] md:text-xs text-slate-500 uppercase mb-1">
        {['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {dias.map((d) => {
          const evs = eventosDoDia(d);
          const ehHoje = inicioDoDia(d).getTime() === hoje;
          const foraMes = d.getMonth() !== mesAtual;
          return (
            <div key={d.toISOString()}
              className={`min-h-[70px] md:min-h-[90px] rounded border p-1 ${foraMes ? 'bg-slate-50 border-slate-100' : 'border-slate-200'} ${ehHoje ? 'ring-2 ring-brand-400' : ''}`}>
              <div className={`text-xs ${foraMes ? 'text-slate-300' : ehHoje ? 'text-brand-600 font-bold' : 'text-slate-700'}`}>
                {d.getDate()}
              </div>
              <div className="space-y-0.5 mt-1">
                {evs.slice(0, 2).map((e) => (
                  <div key={`${e.origem}-${e.id}`}
                    className="text-[10px] truncate text-slate-700 bg-slate-100 rounded px-1">
                    {e.titulo}
                  </div>
                ))}
                {evs.length > 2 && <div className="text-[10px] text-slate-400">+{evs.length - 2}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ModalNovoCompromisso({
  aberto, onFechar, onSalvo, onErro,
}: { aberto: boolean; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
  const [form, setForm] = useState({
    titulo: '', descricao: '', data: '', hora: '', duracaoMin: '60',
    tipo: 'REUNIAO', clienteId: '', processoId: '',
  });
  const [clientes, setClientes] = useState<any[]>([]);
  const [processos, setProcessos] = useState<any[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    api.get('/clientes', { params: { pageSize: 100 } }).then((r) => setClientes(r.data.items));
    api.get('/processos', { params: { pageSize: 100 } }).then((r) => setProcessos(r.data.items));
  }, [aberto]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.data || !form.hora) { onErro('Informe data e hora'); return; }
    const dt = new Date(`${form.data}T${form.hora}:00`);
    setSalvando(true);
    try {
      await api.post('/agenda', {
        titulo: form.titulo,
        descricao: form.descricao || null,
        data: dt.toISOString(),
        duracaoMin: Number(form.duracaoMin),
        tipo: form.tipo,
        clienteId: form.clienteId || null,
        processoId: form.processoId || null,
      });
      setForm({ titulo: '', descricao: '', data: '', hora: '', duracaoMin: '60', tipo: 'REUNIAO', clienteId: '', processoId: '' });
      onSalvo();
    } catch (e: any) {
      onErro(e.response?.data?.erro || 'Erro ao criar compromisso');
    } finally { setSalvando(false); }
  }

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Novo compromisso">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Título *</label>
          <input required value={form.titulo}
            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
          <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="REUNIAO">Reunião</option>
            <option value="AUDIENCIA">Audiência</option>
            <option value="PRAZO">Prazo</option>
            <option value="OUTRO">Outro</option>
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Data *</label>
            <input required type="date" value={form.data}
              onChange={(e) => setForm({ ...form, data: e.target.value })}
              className="w-full px-2 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Hora *</label>
            <input required type="time" value={form.hora}
              onChange={(e) => setForm({ ...form, hora: e.target.value })}
              className="w-full px-2 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Duração</label>
            <select value={form.duracaoMin} onChange={(e) => setForm({ ...form, duracaoMin: e.target.value })}
              className="w-full px-2 py-2 border border-slate-300 rounded-lg text-sm">
              <option value="30">30 min</option>
              <option value="60">1 h</option>
              <option value="90">1 h 30</option>
              <option value="120">2 h</option>
              <option value="240">4 h</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Descrição</label>
          <textarea rows={2} value={form.descricao}
            onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cliente</label>
            <select value={form.clienteId} onChange={(e) => setForm({ ...form, clienteId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
              <option value="">—</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Processo</label>
            <select value={form.processoId} onChange={(e) => setForm({ ...form, processoId: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
              <option value="">—</option>
              {processos.map((p) => <option key={p.id} value={p.id}>{p.numeroCNJ}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
          <button disabled={salvando}
            className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Criar compromisso'}
          </button>
        </div>
      </form>
    </Modal>
  );
}