import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import type { User } from '../lib/api';

interface LoginFormProps {
  ajuda?: string;
  nomeInicial?: string;
  onSuccess?: (user: User) => void;
}

export function LoginForm({ ajuda, nomeInicial = '', onSuccess }: LoginFormProps) {
  const { login } = useAuth();
  const [nome, setNome] = useState(nomeInicial);
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro('');
    const result = await login(nome, senha);
    setEnviando(false);
    if (result.success && result.user) onSuccess?.(result.user);
    else setErro(result.error || 'Não foi possível entrar');
  };

  return (
    <form className="pub-form" onSubmit={handleSubmit}>
      <p className="pub-form-ajuda">
        {ajuda || 'Use o nome e a senha que estão na mensagem do seu convite.'}
      </p>

      {erro && <div className="pub-form-erro" role="alert">{erro}</div>}

      <label htmlFor="login-nome">Nome</label>
      <input
        id="login-nome"
        type="text"
        autoComplete="username"
        autoCapitalize="none"
        value={nome}
        onChange={e => setNome(e.target.value)}
        required
      />

      {/* Senha visível: é simples, vem pronta na mensagem e ajuda quem tem dificuldade para digitar */}
      <label htmlFor="login-senha">Senha</label>
      <input
        id="login-senha"
        type={nome.includes('@') ? 'password' : 'text'}
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={senha}
        onChange={e => setSenha(e.target.value)}
        required
      />

      <button type="submit" className="pub-btn pub-btn-primario pub-btn-bloco" disabled={enviando}>
        {enviando ? 'Entrando...' : 'Entrar'}
      </button>
      <p className="pub-form-rodape">Não achou seu acesso? Fale com os noivos.</p>
    </form>
  );
}
