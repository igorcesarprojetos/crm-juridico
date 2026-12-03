import { ReactNode, useState } from 'react';
import { useAuth } from '../lib/auth';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import React from 'react';

const NAV = [
  { to: '/', label: 'Início', icon: '📊' },
  { to: '/clientes', label: 'Clientes', icon: '👥' },
  { to: '/processos', label: 'Processos', icon: '📁' },
  { to: '/agenda', label: 'Agenda', icon: '📅' },
  { to: '/config', label: 'Configurações', icon: '⚙️' },
];

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex flex-col w-60 bg-black border-r border-slate-200">
        <div className="p-5 border-b border-slate-200">
          <h1 className="font-bold text-slate-100 flex items-center gap-2">
            <span>⚖️</span> CRM Jurídico
          </h1>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
                location.pathname === item.to
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <span>{item.icon}</span> {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-200">
          <div className="text-sm font-medium text-slate-400 truncate">{user?.nome}</div>
          <div className="text-xs text-slate-400 mb-2">{user?.perfil}</div>
          <button
            onClick={handleLogout}
            className="text-xs text-red-600 hover:underline"
          >
            Sair
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar mobile */}
        <header className="md:hidden bg-white border-b border-slate-200 p-3 flex items-center justify-between">
          <button onClick={() => setMenuAberto(!menuAberto)} className="text-2xl">☰</button>
          <span className="font-bold text-slate-800">⚖️ CRM Jurídico</span>
          <button onClick={handleLogout} className="text-sm text-red-600">Sair</button>
        </header>
        {menuAberto && (
          <nav className="md:hidden bg-white border-b border-slate-200 p-2 space-y-1">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuAberto(false)}
                className="block px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-50"
              >
                {item.icon} {item.label}
              </Link>
            ))}
          </nav>
        )}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}