import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clientes from './pages/Clientes';
import ClienteDetalhe from './pages/ClienteDetalhe';
import Processos from './pages/Processos';
import ProcessoDetalhe from './pages/ProcessoDetalhe';
import Agenda from './pages/Agenda';
import Configuracoes from './pages/Configuracoes';
import React from 'react';

function EmBreve({ titulo }: { titulo: string }) {
  return (
    <div className="text-center py-20">
      <div className="text-5xl mb-4">🚧</div>
      <h1 className="text-xl font-bold text-slate-800">{titulo}</h1>
      <p className="text-slate-500 text-sm mt-2">Em desenvolvimento — próxima entrega</p>
    </div>
  );
}

function Rotas() {
  const { user, carregando } = useAuth();
  if (carregando) return <div className="p-8 text-center">Carregando...</div>;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/clientes" element={<Clientes />} />
        <Route path="/clientes/:id" element={<ClienteDetalhe />} />       
        <Route path="/processos" element={<Processos />} />
        <Route path="/processos/:id" element={<ProcessoDetalhe />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/config" element={<Configuracoes />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Rotas />
      </AuthProvider>
    </BrowserRouter>
  );
}