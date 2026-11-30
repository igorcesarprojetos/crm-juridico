import { useEffect } from 'react';

interface Props {
  mensagem: string;
  tipo?: 'sucesso' | 'erro';
  onFechar: () => void;
}

export default function Toast({ mensagem, tipo = 'sucesso', onFechar }: Props) {
  useEffect(() => {
    const t = setTimeout(onFechar, 3000);
    return () => clearTimeout(t);
  }, [onFechar]);

  return (
    <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-lg shadow-lg text-white text-sm ${
      tipo === 'erro' ? 'bg-red-600' : 'bg-green-600'
    }`}>
      {mensagem}
    </div>
  );
}