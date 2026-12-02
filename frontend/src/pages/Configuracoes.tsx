import { useEffect, useState, FormEvent } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import React from 'react';

interface Usuario {
  id: string; nome: string; email: string; perfil: string; ativo: boolean;
}

export default function Configuracoes() {
  const { user } = useAuth();
  const isAdmin = user?.perfil === 'ADMIN';
  const [aba, setAba] = useState<'usuarios' | 'lgpd' | 'sobre'>('usuarios');

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-1">Configurações</h1>
      <p className="text-slate-500 mb-6">Gestão de usuários e conformidade</p>

      <div className="flex gap-2 mb-4 border-b border-slate-200">
        {(['usuarios', 'lgpd', 'sobre'] as const).map((a) => (
          <button key={a} onClick={() => setAba(a)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
              aba === a ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}>
            {a === 'usuarios' ? 'Usuários' : a === 'lgpd' ? 'LGPD' : 'Sobre'}
          </button>
        ))}
      </div>

      {aba === 'usuarios' && <AbaUsuarios isAdmin={isAdmin} />}
      {aba === 'lgpd' && <AbaLGPD isAdmin={isAdmin} />}
      {aba === 'sobre' && <AbaSobre />}
    </div>
  );
}

function AbaUsuarios({ isAdmin }: { isAdmin: boolean }) {
  const [users, setUsers] = useState<Usuario[]>([]);
  const [modalAberto, setModalAberto] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'sucesso' | 'erro' } | null>(null);

  async function carregar() {
    const url = isAdmin ? '/users/admin' : '/users';
    const { data } = await api.get(url);
    setUsers(data.users);
  }

  useEffect(() => { carregar(); }, []);

  return (
    <div>
      <div className="flex justify-end mb-3">
        {isAdmin && (
          <button onClick={() => setModalAberto(true)}
            className="bg-brand-600 hover:bg-brand-700 text-white text-sm px-4 py-2 rounded-lg">
            + Novo usuário
          </button>
        )}
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-left text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Nome</th>
              {isAdmin && <th className="px-4 py-3">E-mail</th>}
              <th className="px-4 py-3">Perfil</th>
              {isAdmin && <th className="px-4 py-3">Status</th>}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-slate-100">
                <td className="px-4 py-3 font-medium text-slate-800">{u.nome}</td>
                {isAdmin && <td className="px-4 py-3 text-slate-600">{(u as any).email}</td>}
                <td className="px-4 py-3 text-slate-600">{u.perfil}</td>
                {isAdmin && (
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${(u as any).ativo ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {(u as any).ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ModalNovoUsuario
        aberto={modalAberto}
        onFechar={() => setModalAberto(false)}
        onSalvo={() => { setModalAberto(false); setToast({ msg: 'Usuário criado', tipo: 'sucesso' }); carregar(); }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />
      {toast && <Toast mensagem={toast.msg} tipo={toast.tipo} onFechar={() => setToast(null)} />}
    </div>
  );
}

function ModalNovoUsuario({
  aberto, onFechar, onSalvo, onErro,
}: { aberto: boolean; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
  const [form, setForm] = useState({ nome: '', email: '', senha: '', perfil: 'ADVOGADO' });
  const [salvando, setSalvando] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      await api.post('/users', form);
      setForm({ nome: '', email: '', senha: '', perfil: 'ADVOGADO' });
      onSalvo();
    } catch (e: any) {
      onErro(e.response?.data?.erro || 'Erro ao criar usuário');
    } finally { setSalvando(false); }
  }

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Novo usuário">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nome *</label>
          <input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">E-mail *</label>
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Senha *</label>
          <input required type="password" minLength={6} value={form.senha}
            onChange={(e) => setForm({ ...form, senha: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Perfil</label>
          <select value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="ADVOGADO">Advogado</option>
            <option value="SECRETARIA">Secretaria</option>
            <option value="ADMIN">Administrador</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar}
            className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
          <button disabled={salvando}
            className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Criar usuário'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function AbaLGPD({ isAdmin }: { isAdmin: boolean }) {
  const [clienteId, setClienteId] = useState('');
  const [toast, setToast] = useState<{ msg: string; tipo: 'sucesso' | 'erro' } | null>(null);

  async function exportar() {
    if (!clienteId) return;
    try {
      const res = await api.get(`/lgpd/clientes/${clienteId}/exportar`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cliente-${clienteId}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setToast({ msg: 'Dados exportados', tipo: 'sucesso' });
    } catch {
      setToast({ msg: 'Erro na exportação', tipo: 'erro' });
    }
  }

  async function anonimizar() {
    if (!clienteId) return;
    if (!confirm('Anonimizar os dados deste cliente? Esta ação é irreversível.')) return;
    try {
      await api.delete(`/lgpd/clientes/${clienteId}/anonimizar`);
      setToast({ msg: 'Cliente anonimizado', tipo: 'sucesso' });
    } catch {
      setToast({ msg: 'Erro na anonimização', tipo: 'erro' });
    }
  }

  return (
    <div className="space-y-4">
      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <h2 className="font-semibold text-slate-800 mb-2">Portabilidade de dados (LGPD Art. 18, V)</h2>
        <p className="text-sm text-slate-500 mb-3">
          Exporta todos os dados de um cliente em formato JSON. Atende ao direito do titular de receber seus dados.
        </p>
        <div className="flex flex-col md:flex-row gap-2">
          <input value={clienteId} onChange={(e) => setClienteId(e.target.value)}
            placeholder="ID do cliente"
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono" />
          <button onClick={exportar}
            className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm">
            Exportar JSON
          </button>
        </div>
      </section>

      {isAdmin && (
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-2">Direito ao esquecimento (LGPD Art. 18, VI)</h2>
          <p className="text-sm text-slate-500 mb-3">
            Anonimiza os dados pessoais do cliente (nome, CPF, contato) mantendo o histórico processual para fins legais.
            <strong className="text-red-600"> Ação irreversível.</strong>
          </p>
          <div className="flex flex-col md:flex-row gap-2">
            <input value={clienteId} onChange={(e) => setClienteId(e.target.value)}
              placeholder="ID do cliente"
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono" />
            <button onClick={anonimizar}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm">
              Anonimizar cliente
            </button>
          </div>
        </section>
      )}

      <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
        <h2 className="font-semibold text-slate-800 mb-2">Medidas técnicas de proteção</h2>
        <ul className="text-sm text-slate-600 space-y-1.5 list-disc list-inside">
          <li>Criptografia em trânsito (HTTPS/TLS)</li>
          <li>Senhas armazenadas com bcrypt (hash + salt)</li>
          <li>Autenticação via JWT com expiração</li>
          <li>Controle de acesso por perfil (admin, advogado, secretaria)</li>
          <li>Registro de auditoria de todas as operações sensíveis</li>
          <li>Backup automático diário com retenção mínima de 30 dias</li>
        </ul>
      </section>

      {toast && <Toast mensagem={toast.msg} tipo={toast.tipo} onFechar={() => setToast(null)} />}
    </div>
  );
}

function AbaSobre() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
      <h2 className="font-semibold text-slate-800 mb-3">CRM Jurídico — v1.0</h2>
      <p className="text-sm text-slate-600 mb-4">
        Sistema de gestão para escritórios de advocacia: clientes, atendimentos, processos,
        prazos, agenda e conformidade LGPD.
      </p>
      <h3 className="font-semibold text-slate-800 text-sm mb-2 mt-5">Stack técnica</h3>
      <ul className="text-sm text-slate-600 list-disc list-inside space-y-1">
        <li>Frontend: React + Vite + TypeScript + Tailwind CSS</li>
        <li>Backend: Node.js + Fastify + TypeScript + Zod</li>
        <li>ORM: Prisma</li>
        <li>Banco: MySQL</li>
        <li>Autenticação: JWT + bcrypt</li>
      </ul>
    </div>
  );
}