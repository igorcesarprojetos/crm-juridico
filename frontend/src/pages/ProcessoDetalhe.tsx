import { useEffect, useState, FormEvent, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Toast from '../components/Toast';
import React from 'react';

interface Andamento { id: string; data: string; descricao: string; user: { nome: string } }
interface Prazo { id: string; descricao: string; data: string; concluido: boolean }
interface Anexo { id: string; nomeOriginal: string; tamanho: number; createdAt: string }
interface Processo {
  id: string;
  numeroCNJ: string;
  vara: string | null;
  comarca: string | null;
  tipoAcao: string;
  status: string;
  valorCausa: string | null;
  distribuicao: string | null;
  cliente: { id: string; nome: string; tipo: string; telefone: string | null; email: string | null };
  advogado: { id: string; nome: string };
  andamentos: Andamento[];
  prazos: Prazo[];
}

function corPrazo(data: string) {
  const dias = Math.ceil((new Date(data).getTime() - Date.now()) / 86400000);
  if (dias < 0) return 'bg-slate-400';
  if (dias <= 2) return 'bg-red-500';
  if (dias <= 5) return 'bg-yellow-500';
  return 'bg-green-500';
}

function formatarTamanho(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ProcessoDetalhe() {
  const { id } = useParams();
  const [processo, setProcesso] = useState<Processo | null>(null);
  const [anexos, setAnexos] = useState<Anexo[]>([]);
  const [modalAndamento, setModalAndamento] = useState(false);
  const [modalPrazo, setModalPrazo] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'sucesso' | 'erro' } | null>(null);
  const inputFile = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function carregar() {
    const { data } = await api.get(`/processos/${id}`);
    setProcesso(data.processo);
    const r = await api.get(`/anexos/processo/${id}`);
    setAnexos(r.data.anexos);
  }

  useEffect(() => { carregar(); }, [id]);

  async function concluirPrazo(prazoId: string) {
    await api.patch(`/processos/prazos/${prazoId}/concluir`);
    carregar();
  }

  async function excluirAnexo(anexoId: string) {
    if (!confirm('Excluir este anexo?')) return;
    await api.delete(`/anexos/${anexoId}`);
    carregar();
  }

  async function uploadAnexo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      await api.post(`/anexos/processo/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setToast({ msg: 'Anexo enviado', tipo: 'sucesso' });
      carregar();
    } catch (err: any) {
      setToast({ msg: err.response?.data?.erro || 'Erro no upload', tipo: 'erro' });
    } finally {
      setUploading(false);
      if (inputFile.current) inputFile.current.value = '';
    }
  }

  if (!processo) return <div className="text-slate-500">Carregando...</div>;

  return (
    <div>
      <Link to="/processos" className="text-sm text-brand-600 hover:underline">‹ Voltar para processos</Link>

      {/* Cabeçalho */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 md:p-6 mt-3 mb-4">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 font-mono">{processo.numeroCNJ}</div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-800 mt-1">{processo.tipoAcao}</h1>
            <div className="mt-2"><Badge status={processo.status} /></div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setModalAndamento(true)}
              className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg">
              + Andamento
            </button>
            <button onClick={() => setModalPrazo(true)}
              className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium px-4 py-2 rounded-lg">
              + Prazo
            </button>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        {/* Dados */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-3">Dados principais</h2>
          <dl className="text-sm space-y-2">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Cliente</dt>
              <dd className="text-slate-800 text-right">
                <Link to={`/clientes/${processo.cliente.id}`} className="hover:underline">
                  {processo.cliente.tipo === 'PF' ? '👤' : '🏢'} {processo.cliente.nome}
                </Link>
              </dd>
            </div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Advogado</dt>
              <dd className="text-slate-800">{processo.advogado.nome}</dd>
            </div>
            {processo.vara && <div className="flex justify-between gap-3"><dt className="text-slate-500">Vara</dt>
              <dd className="text-slate-800 text-right">{processo.vara}</dd></div>}
            {processo.comarca && <div className="flex justify-between gap-3"><dt className="text-slate-500">Comarca</dt>
              <dd className="text-slate-800 text-right">{processo.comarca}</dd></div>}
            {processo.valorCausa && <div className="flex justify-between gap-3"><dt className="text-slate-500">Valor da causa</dt>
              <dd className="text-slate-800">
                R$ {Number(processo.valorCausa).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </dd></div>}
            {processo.distribuicao && <div className="flex justify-between gap-3"><dt className="text-slate-500">Distribuição</dt>
              <dd className="text-slate-800">{new Date(processo.distribuicao).toLocaleDateString('pt-BR')}</dd></div>}
          </dl>
        </section>

        {/* Prazos */}
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-3">Prazos</h2>
          {processo.prazos.length === 0 ? (
            <p className="text-sm text-slate-400">Nenhum prazo cadastrado.</p>
          ) : (
            <ul className="space-y-2">
              {processo.prazos.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-sm">
                  <span className={`w-2.5 h-2.5 rounded-full ${p.concluido ? 'bg-slate-300' : corPrazo(p.data)}`} />
                  <div className="flex-1 min-w-0">
                    <div className={`truncate ${p.concluido ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                      {p.descricao}
                    </div>
                    <div className="text-xs text-slate-500">
                      {new Date(p.data).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                  {!p.concluido && (
                    <button onClick={() => concluirPrazo(p.id)}
                      className="text-xs text-brand-600 hover:underline whitespace-nowrap">
                      ✓ Concluir
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Andamentos */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-4">
        <h2 className="font-semibold text-slate-800 mb-4">
          Andamentos ({processo.andamentos.length})
        </h2>
        {processo.andamentos.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhum andamento registrado.</p>
        ) : (
          <ol className="relative border-l border-slate-200 ml-2 space-y-4">
            {processo.andamentos.map((a) => (
              <li key={a.id} className="ml-4">
                <span className="absolute -left-1.5 w-3 h-3 bg-brand-500 rounded-full border-2 border-white" />
                <div className="text-sm text-slate-800">{a.descricao}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {new Date(a.data).toLocaleString('pt-BR')} · {a.user.nome}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Anexos */}
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-slate-800">Anexos ({anexos.length})</h2>
          <div>
            <input ref={inputFile} type="file" className="hidden" onChange={uploadAnexo} />
            <button onClick={() => inputFile.current?.click()} disabled={uploading}
              className="text-sm bg-slate-800 hover:bg-slate-900 text-white px-3 py-1.5 rounded-lg disabled:opacity-50">
              {uploading ? 'Enviando...' : '+ Anexar arquivo'}
            </button>
          </div>
        </div>
        {anexos.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhum arquivo anexado. (PDF, DOC, DOCX, imagens — até 10MB)</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {anexos.map((a) => (
              <li key={a.id} className="py-2 flex items-center gap-3 text-sm">
                <span>📄</span>
                <div className="flex-1 min-w-0">
                  <div className="text-slate-800 truncate">{a.nomeOriginal}</div>
                  <div className="text-xs text-slate-500">
                    {formatarTamanho(a.tamanho)} · {new Date(a.createdAt).toLocaleDateString('pt-BR')}
                  </div>
                </div>
                <a href={`/api/anexos/${a.id}/download`} target="_blank" rel="noreferrer"
                  className="text-xs text-brand-600 hover:underline">
                  Baixar
                </a>
                <button onClick={() => excluirAnexo(a.id)}
                  className="text-xs text-red-600 hover:underline">
                  Excluir
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ModalNovoAndamento
        aberto={modalAndamento}
        processoId={processo.id}
        onFechar={() => setModalAndamento(false)}
        onSalvo={() => { setModalAndamento(false); setToast({ msg: 'Andamento registrado', tipo: 'sucesso' }); carregar(); }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />
      <ModalNovoPrazo
        aberto={modalPrazo}
        processoId={processo.id}
        onFechar={() => setModalPrazo(false)}
        onSalvo={() => { setModalPrazo(false); setToast({ msg: 'Prazo cadastrado', tipo: 'sucesso' }); carregar(); }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />
      {toast && <Toast mensagem={toast.msg} tipo={toast.tipo} onFechar={() => setToast(null)} />}
    </div>
  );
}

function ModalNovoAndamento({
  aberto, processoId, onFechar, onSalvo, onErro,
}: { aberto: boolean; processoId: string; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
  const [descricao, setDescricao] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      await api.post(`/processos/${processoId}/andamentos`, { descricao });
      setDescricao('');
      onSalvo();
    } catch (e: any) {
      onErro(e.response?.data?.erro || 'Erro');
    } finally { setSalvando(false); }
  }

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Novo andamento">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Descrição *</label>
          <textarea required rows={4} value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex.: Petição inicial protocolada..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onFechar}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
          <button disabled={salvando}
            className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Registrar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ModalNovoPrazo({
  aberto, processoId, onFechar, onSalvo, onErro,
}: { aberto: boolean; processoId: string; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      await api.post(`/processos/${processoId}/prazos`, {
        descricao,
        data: new Date(data).toISOString(),
      });
      setDescricao(''); setData('');
      onSalvo();
    } catch (e: any) {
      onErro(e.response?.data?.erro || 'Erro');
    } finally { setSalvando(false); }
  }

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Novo prazo">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Descrição *</label>
          <input required value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex.: Contestação"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Data *</label>
          <input required type="date" value={data}
            onChange={(e) => setData(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onFechar}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
          <button disabled={salvando || !data}
            className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Cadastrar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}