import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { api } from './api';
import React from 'react';

type User = { id: string; nome: string; email: string; perfil: string };

interface AuthCtx {
  user: User | null;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => void;
  carregando: boolean;
}

const Ctx = createContext<AuthCtx>({} as AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (saved) setUser(JSON.parse(saved));
    setCarregando(false);
  }, []);

  async function login(email: string, senha: string) {
    const { data } = await api.post('/auth/login', { email, senha });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  return <Ctx.Provider value={{ user, login, logout, carregando }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);