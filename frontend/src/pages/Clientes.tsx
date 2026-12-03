import { useEffect, useState, FormEvent,MouseEventHandler } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import React from 'react';

class Cliente {
  id: string;
  tipo: 'PF' | 'PJ';
  nome: string;
  cpfCnpj: string | null;
  email: string | null;
  telefone: string | null;
  endereco: string | null;
  observacoes: string | null;
  ativo: boolean;
  _count: { processos: number; atendimentos: number };

  constructor(
    id:string,
    tipo:'PF'|'PJ',
    nome: string,
    cpfCnpj: string | null,
    email: string | null,
    telefone: string | null,
    endereco: string | null,
    observacoes: string | null,
    ativo: boolean,
    _count: { processos: number; atendimentos: number }){

    this.id=id
    this.tipo= tipo
    this.nome=nome
    this.cpfCnpj = cpfCnpj
    this.email=email
    this.telefone=telefone
    this.endereco=endereco
    this.observacoes=observacoes
    this.ativo=ativo
    this._count = _count

  }
}

export default function Clientes() {
  const [items, setItems] = useState<Cliente[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'sucesso' | 'erro' } | null>(null);
  const [cliente, setCliente] = useState<Cliente | null>(null);

  async function carregar() {
    setCarregando(true);
    try {
      const params: any = { page, pageSize: 20 };
      if (q) params.q = q;
      if (tipo) params.tipo = tipo;
      const { data } = await api.get('/clientes', { params });
      setItems(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => { carregar(); }, [page, tipo]);

  function buscar(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    carregar();
  }

  async function desativarCliente(cliente: Cliente){

    if (!cliente || (cliente && !cliente.id) ) return;
    //if (!confirm(`Deseja desativar o cliente ${cliente.nome} ? Esta ação é irreversível.`)) return;
    if (!confirm(`Deseja desativar o cliente ${cliente.nome} ?`)) return;
    try {
      await api.delete(`/clientes/${cliente.id}`);
      setToast({ msg: 'Cliente desativado', tipo: 'sucesso' });
      carregar()
    } catch(e) {
      setToast({ msg: 'Erro ao desativar cliente', tipo: 'erro' });
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Clientes</h1>
          <p className="text-slate-500 text-sm">{total} cliente(s) cadastrado(s)</p>
        </div>
        <button
          onClick={() => {setModalAberto(true); setCliente(null);}}
          className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2 rounded-lg"
        >
          + Novo cliente
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-4">
        <form onSubmit={buscar} className="flex flex-col md:flex-row gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="🔍 Buscar por nome, CPF/CNPJ, telefone ou e-mail..."
            className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
          />
          <select
            value={tipo}
            onChange={(e) => { setTipo(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Todos</option>
            <option value="PF">Pessoa Física</option>
            <option value="PJ">Pessoa Jurídica</option>
          </select>
          <button type="submit" className="bg-slate-800 hover:bg-slate-900 text-white text-sm px-4 py-2 rounded-lg">
            Buscar
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Desktop */}
        <table className="hidden md:table w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-left text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">CPF/CNPJ</th>
              <th className="px-4 py-3">Telefone</th>
              <th className="px-4 py-3">Processos</th>
              <th className="px-4 py-3">Atendimentos</th>
              <th className="px-4 py-3"></th>              
              <th className="px-4 py-3"></th>              
              <th className="px-4 py-3"></th>              
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link to={`/clientes/${c.id}`} className="font-medium text-slate-800 hover:text-brand-600">
                    {c.tipo === 'PF' ? '👤' : '🏢'} {c.nome}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{c.cpfCnpj || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{c.telefone || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{c._count.processos}</td>
                <td className="px-4 py-3 text-slate-600">{c._count.atendimentos}</td>
                 <td className="px-4 py-3 text-right">
                  <Link to={''} onClick={()=>
                      {
                        setModalAberto(true); 
                        setCliente(c);
                      }
                    } 
                    className="text-brand-600 hover:underline text-xs">
                    <i className="fa-solid fa-pen"></i>Editar →
                  </Link>
                </td><td className="px-4 py-3 text-right">                  
                  { c.ativo && <Link to={''} onClick={()=>desativarCliente(c)} className="text-brand-600 hover:underline text-xs">
                    <i className="fa-solid fa-lock-open"></i>Desativar →
                  </Link>}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/clientes/${c.id}`} className="text-brand-600 hover:underline text-xs">
                    <i className="fa-solid fa-receipt"></i>Ver ficha →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Mobile */}
        {/* <div className="md:hidden divide-y divide-slate-100">
          {items.map((c) => (
            <Link key={c.id} to={`/clientes/${c.id}`} className="block p-4 hover:bg-slate-50">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-slate-800 truncate">
                    {c.tipo === 'PF' ? '👤' : '🏢'} {c.nome}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{c.cpfCnpj || c.telefone || '—'}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {c._count.processos} processo(s) · {c._count.atendimentos} atendimento(s)
                  </div>
                </div>
                <span className="text-slate-400"><i className="fa-solid fa-receipt"></i>→</span>
              </div>
            </Link>
          ))}
        </div> */}

        {/* Mobile */}
        <div className="md:hidden divide-y divide-slate-100">
          {items.map((c) => (
            <div key={c.id} className="p-4 hover:bg-slate-50">
              <div className="min-w-0">
                <Link
                  to={`/clientes/${c.id}`}
                  className="font-medium text-slate-800 hover:text-brand-600 block truncate"
                >
                  {c.tipo === 'PF' ? '👤' : '🏢'} {c.nome}
                </Link>
                <div className="text-xs text-slate-500 mt-0.5">
                  {c.cpfCnpj || c.telefone || '—'}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {c._count.processos} processo(s) · {c._count.atendimentos} atendimento(s)
                </div>
              </div>

              {/* Barra de ações mobile */}
              <div className="flex items-center justify-end gap-4 mt-3 pt-2.5 border-t border-slate-100 text-xs">
                <button
                  onClick={() => {
                    setModalAberto(true);
                    setCliente(c);
                  }}
                  className="text-brand-600 hover:underline flex items-center gap-1"
                >
                  <i className="fa-solid fa-pen"></i> Editar →
                </button>

                {c.ativo && (
                  <button
                    onClick={() => desativarCliente(c)}
                    className="text-brand-600 hover:underline flex items-center gap-1"
                  >
                    <i className="fa-solid fa-lock-open"></i> Desativar →
                  </button>
                )}

                <Link
                  to={`/clientes/${c.id}`}
                  className="text-brand-600 hover:underline flex items-center gap-1"
                >
                  <i className="fa-solid fa-receipt"></i> Ver ficha →
                </Link>
              </div>
            </div>
          ))}
        </div>


        {items.length === 0 && !carregando && (
          <div className="p-8 text-center text-slate-500 text-sm">
            Nenhum cliente encontrado. {q && 'Tente outro termo de busca.'}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-slate-600">
          <span>Página {page} de {totalPages}</span>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40"
            >
              ‹ Anterior
            </button>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40"
            >
              Próxima ›
            </button>
          </div>
        </div>
      )}

      {/* <ModalNovoCliente
        aberto={modalAberto}
        onFechar={() => setModalAberto(false)}
        onSalvo={() => {
          setModalAberto(false);
          setToast({ msg: 'Cliente criado com sucesso', tipo: 'sucesso' });
          carregar();
        }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />    */}
      
      <ModalCliente
        aberto={modalAberto}
        cliente={cliente}
        onFechar={() => {setModalAberto(false);  setCliente(null);} }
        onSalvo={() => {
          setModalAberto(false);
          setCliente(null);
          setToast({ msg: cliente && cliente.id? 'Cliente atualizado' :'Cliente criado com sucesso', tipo: 'sucesso' });
          carregar();
        }}
        onErro={(m) => setToast({ msg: m, tipo: 'erro' })}
      />

      {toast && <Toast mensagem={toast.msg} tipo={toast.tipo} onFechar={() => setToast(null)} />}
    </div>
  );
}

// function ModalNovoCliente({
//   aberto, onFechar, onSalvo, onErro,
// }: { aberto: boolean; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
//   const [tipo, setTipo] = useState<'PF' | 'PJ'>('PF');
//   const [nome, setNome] = useState('');
//   const [cpfCnpj, setCpfCnpj] = useState('');
//   const [email, setEmail] = useState('');
//   const [telefone, setTelefone] = useState('');
//   const [endereco, setEndereco] = useState('');
//   const [observacoes, setObservacoes] = useState('');
//   const [salvando, setSalvando] = useState(false);

//   async function submit(e: FormEvent) {
//     e.preventDefault();
//     setSalvando(true);
//     try {
//       await api.post('/clientes', {
//         tipo, nome, cpfCnpj, email, telefone, endereco, observacoes,
//       });
//       setNome(''); setCpfCnpj(''); setEmail(''); setTelefone(''); setEndereco(''); setObservacoes('');
//       onSalvo();
//     } catch (e: any) {
//       onErro(e.response?.data?.erro || 'Erro ao criar cliente');
//     } finally {
//       setSalvando(false);
//     }
//   }

//   return (
//     <Modal aberto={aberto} onFechar={onFechar} titulo="Novo cliente">
//       <form onSubmit={submit} className="space-y-3">
//         <div>
//           <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
//           <div className="flex gap-2">
//             <button type="button" onClick={() => setTipo('PF')}
//               className={`flex-1 py-2 rounded-lg border text-sm ${tipo === 'PF' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300'}`}>
//               👤 Pessoa Física
//             </button>
//             <button type="button" onClick={() => setTipo('PJ')}
//               className={`flex-1 py-2 rounded-lg border text-sm ${tipo === 'PJ' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300'}`}>
//               🏢 Pessoa Jurídica
//             </button>
//           </div>
//         </div>
//         <div>
//           <label className="block text-sm font-medium text-slate-700 mb-1">Nome *</label>
//           <input required value={nome} onChange={(e) => setNome(e.target.value)}
//             className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
//         </div>
//         <div className="grid grid-cols-2 gap-3">
//           <div>
//             <label className="block text-sm font-medium text-slate-700 mb-1">{tipo === 'PF' ? 'CPF' : 'CNPJ'}</label>
//             <input value={cpfCnpj} onChange={(e) => setCpfCnpj(e.target.value)}
//               className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
//           </div>
//           <div>
//             <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
//             <input value={telefone} onChange={(e) => setTelefone(e.target.value)}
//               className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
//           </div>
//         </div>
//         <div>
//           <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
//           <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
//             className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
//         </div>
//         <div>
//           <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
//           <input value={endereco} onChange={(e) => setEndereco(e.target.value)}
//             className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
//         </div>
//         <div>
//           <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
//           <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={3}
//             className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
//         </div>
//         <div className="flex justify-end gap-2 pt-2">
//           <button type="button" onClick={onFechar} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">
//             Cancelar
//           </button>
//           <button disabled={salvando} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
//             {salvando ? 'Salvando...' : 'Salvar cliente'}
//           </button>
//         </div>
//       </form>
//     </Modal>
//   );
// }

function ModalCliente({
  aberto, cliente, onFechar, onSalvo, onErro,
}: { aberto: boolean; cliente:Cliente|null; onFechar: () => void; onSalvo: () => void; onErro: (m: string) => void }) {
  const isCliente = cliente && cliente.id? true : false ; 

  const [tipo, setTipo] = useState<'PF' | 'PJ'>('PF');
  const [nome, setNome] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [endereco, setEndereco] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [ativo, setAtivo] = useState(false);
  //const [stateCliente , setCliente] = useState<Cliente | null>(null);
  
  // ✅ useEffect SEMPRE no topo, sem condicional
  useEffect(() => {
    if (cliente) {
      setTipo(cliente.tipo || 'PF');
      setNome(cliente.nome || '');
      setCpfCnpj(cliente.cpfCnpj || '');
      setEmail(cliente.email || '');
      setTelefone(cliente.telefone || '');
      setEndereco(cliente.endereco || '');
      setObservacoes(cliente.observacoes || '');
      setAtivo(cliente.ativo);
    } else {
      // reset para "novo cliente"
      setTipo('PF');
      setNome('');
      setCpfCnpj('');
      setEmail('');
      setTelefone('');
      setEndereco('');
      setObservacoes('');
      setAtivo(false);
    }
  }, [cliente, aberto]);  // 👈 inclua `aberto` também

  async function submit(e: FormEvent) {
      e.preventDefault();
      setSalvando(true);
      try {
        if(isCliente){
          await api.put(`/clientes/${cliente!.id}`, {
            tipo, nome, cpfCnpj, email, telefone, endereco, observacoes,ativo
            });
        }else{
          await api.post('/clientes', {
            tipo, nome, cpfCnpj, email, telefone, endereco, observacoes,ativo
          });
        }   
        setNome(''); setCpfCnpj(''); setEmail(''); setTelefone(''); setEndereco(''); setObservacoes('');
        onSalvo();
      } catch (e: any) {
        if(isCliente){
          onErro(e.response?.data?.erro || 'Erro ao editar cliente');
        }else{
          onErro(e.response?.data?.erro || 'Erro ao criar cliente');
        }
      } finally {
        setSalvando(false);
      }
  }

  return (
    <Modal aberto={aberto} onFechar={onFechar} titulo="Novo cliente">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setTipo('PF')}
              className={`flex-1 py-2 rounded-lg border text-sm ${tipo === 'PF' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300'}`}>
              👤 Pessoa Física
            </button>
            <button type="button" onClick={() => setTipo('PJ')}
              className={`flex-1 py-2 rounded-lg border text-sm ${tipo === 'PJ' ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300'}`}>
              🏢 Pessoa Jurídica
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nome *</label>
          <input required value={nome} onChange={(e) => setNome(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{tipo === 'PF' ? 'CPF' : 'CNPJ'}</label>
            <input value={cpfCnpj!} onChange={(e) => setCpfCnpj(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Telefone</label>
            <input value={telefone!} onChange={(e) => setTelefone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
          <input type="email" value={email!} onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Endereço</label>
          <input value={endereco!} onChange={(e) => setEndereco(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Observações</label>
          <textarea value={observacoes!} onChange={(e) => setObservacoes(e.target.value)} rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Ativo</label>
          <input type='checkbox'  checked={ativo} onChange={(e) => setAtivo(e.target.checked)} 
          className="px-3 py-2 border border-slate-300 rounded-lg" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onFechar} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">
            Cancelar
          </button>
          <button disabled={salvando} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-sm rounded-lg disabled:opacity-50">
            {salvando ? 'Salvando...' : 'Salvar cliente'}
          </button>
        </div>
      </form>
    </Modal>
  );
}