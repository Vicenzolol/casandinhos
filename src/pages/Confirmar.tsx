// Confirmação de presença: o responsável entra com o acesso do convite e responde por todos
import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { CalendarPlus, Check, Gift, X } from 'lucide-react';
import { Carregando, LayoutConvidado } from '../components/LayoutConvidado';
import { LoginForm } from '../components/LoginForm';
import { eventoCasamento, prazoConfirmacao } from '../data/casamento';
import { useAuth } from '../hooks/useAuth';
import { baixarIcs } from '../lib/calendario';
import { convitesApi, type MeuConvite, type Pessoa } from '../lib/convitesApi';
import { formatarIdade, IDADES } from '../lib/formatar';
import '../styles/Convites.css';

export function Confirmar() {
  const { user, loading, logout, isAdmin } = useAuth();
  const [params] = useSearchParams();

  return (
    <LayoutConvidado
      titulo="Confirmar presença"
      subtitulo={prazoConfirmacao ? `Responda até ${prazoConfirmacao}` : undefined}
    >
      {loading && <Carregando />}

      {!loading && !user && (
        <section className="rsvp-cartao">
          <LoginForm nomeInicial={(params.get('nome') ?? '').replace(/-/g, ' ')} />
        </section>
      )}

      {!loading && user && (
        <>
          {isAdmin()
            ? <p className="rsvp-nota">Você entrou como noivos. As respostas ficam em <Link to="/presentes">Painel</Link> → Convites.</p>
            : <Resposta key={user.id} />}
          <p className="rsvp-quem">
            <span>Você entrou como <strong>{user.nome}</strong></span>
            <button type="button" className="cvt-link" onClick={logout}>Sair</button>
          </p>
        </>
      )}
    </LayoutConvidado>
  );
}

function Resposta() {
  const [convite, setConvite] = useState<MeuConvite | null>(null);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState(false);

  const carregar = useCallback(async () => {
    const r = await convitesApi.meu();
    if (r.success && r.convite) setConvite(r.convite);
    else setErro(r.error || 'Não foi possível carregar o convite');
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  if (erro) return <p className="rsvp-nota" role="alert">{erro}</p>;
  if (!convite) return <Carregando />;

  // Se os noivos incluírem alguém (ou marcarem uma criança) depois, o formulário volta a aparecer
  const completo = convite.pessoas.every(p => p.status !== 'pendente' && !(p.status === 'vai' && p.pedirIdade && p.idade === null));
  if (completo && !editando) return <Resumo convite={convite} onAlterar={() => setEditando(true)} />;

  return <Formulario convite={convite} onSalvo={novo => { setConvite(novo); setEditando(false); }} />;
}

type Escolha = { vai: boolean | null; idade: string };

function Formulario({ convite, onSalvo }: { convite: MeuConvite; onSalvo: (convite: MeuConvite) => void }) {
  const varios = convite.pessoas.length > 1;
  const [escolhas, setEscolhas] = useState<Record<number, Escolha>>(() => Object.fromEntries(
    convite.pessoas.map(p => [p.id, {
      vai: p.status === 'pendente' ? null : p.status === 'vai',
      idade: p.idade === null ? '' : String(p.idade),
    }]),
  ));
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const mudar = (id: number, mudanca: Partial<Escolha>) =>
    setEscolhas(atual => ({ ...atual, [id]: { ...atual[id], ...mudanca } }));

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const semResposta = convite.pessoas.find(p => escolhas[p.id].vai === null);
    if (semResposta) {
      setErro(varios ? `Falta responder por ${semResposta.nome}.` : 'Escolha se você vai ou não.');
      return;
    }
    setErro('');
    setEnviando(true);
    const r = await convitesApi.responder(convite.pessoas.map(p => {
      const { vai, idade } = escolhas[p.id];
      return { pessoaId: p.id, vai: vai === true, ...(p.pedirIdade && vai ? { idade: Number(idade) } : {}) };
    }));
    setEnviando(false);
    if (r.success && r.convite) onSalvo(r.convite);
    else setErro(r.error || 'Não foi possível confirmar. Tente de novo.');
  };

  return (
    <form className="rsvp-cartao" onSubmit={enviar}>
      <h2>{convite.nome}</h2>
      <p className="rsvp-nota">{varios ? 'Marque quem vai estar com a gente.' : 'Você vai estar com a gente?'}</p>

      <ul className="rsvp-lista">
        {convite.pessoas.map(p => (
          <LinhaPessoa key={p.id} pessoa={p} escolha={escolhas[p.id]} onMudar={m => mudar(p.id, m)} />
        ))}
      </ul>

      {erro && <div className="pub-form-erro" role="alert">{erro}</div>}
      <button type="submit" className="pub-btn pub-btn-primario pub-btn-bloco" disabled={enviando}>
        {enviando ? 'Enviando...' : 'Enviar resposta'}
      </button>
    </form>
  );
}

function LinhaPessoa({ pessoa, escolha, onMudar }: { pessoa: Pessoa; escolha: Escolha; onMudar: (m: Partial<Escolha>) => void }) {
  const opcao = (vai: boolean, rotulo: string) => (
    <label className={`rsvp-opcao ${escolha.vai === vai ? (vai ? 'vai' : 'nao') : ''}`}>
      <input type="radio" name={`pessoa-${pessoa.id}`} checked={escolha.vai === vai} onChange={() => onMudar({ vai })} />
      {vai ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />} {rotulo}
    </label>
  );

  return (
    <li>
      <fieldset className="rsvp-pessoa">
        <legend>{pessoa.nome}</legend>
        <div className="rsvp-opcoes">
          {opcao(true, 'Vai')}
          {opcao(false, 'Não vai')}
        </div>
        {pessoa.pedirIdade && escolha.vai && (
          <label className="rsvp-idade">
            Idade de {pessoa.nome} (para o buffet)
            <select value={escolha.idade} onChange={e => onMudar({ idade: e.target.value })} required>
              <option value="">Escolha</option>
              {IDADES.map(i => <option key={i} value={i}>{formatarIdade(i)}</option>)}
            </select>
          </label>
        )}
      </fieldset>
    </li>
  );
}

function Resumo({ convite, onAlterar }: { convite: MeuConvite; onAlterar: () => void }) {
  const alguemVai = convite.pessoas.some(p => p.status === 'vai');

  return (
    <section className="rsvp-cartao" role="status">
      <h2>{alguemVai ? 'Presença confirmada!' : 'Resposta recebida'}</h2>
      <p className="rsvp-nota">
        {alguemVai ? 'Que alegria! Até o grande dia.' : 'Vamos sentir sua falta. Obrigado por avisar.'}
      </p>

      <ul className="rsvp-lista rsvp-resumo">
        {convite.pessoas.map(p => (
          <li key={p.id}>
            <span>{p.nome}{p.status === 'vai' && p.pedirIdade && p.idade !== null && <small> · {formatarIdade(p.idade)}</small>}</span>
            <span className={`rsvp-selo ${p.status}`}>{p.status === 'vai' ? 'Vai' : 'Não vai'}</span>
          </li>
        ))}
      </ul>

      <div className="site-acoes">
        {alguemVai && (
          <button type="button" className="pub-btn pub-btn-primario" onClick={() => baixarIcs(eventoCasamento)}>
            <CalendarPlus size={16} aria-hidden="true" /> Salvar a data
          </button>
        )}
        <Link to="/presentes" className="pub-btn pub-btn-secundario"><Gift size={16} aria-hidden="true" /> Presentes</Link>
        <button type="button" className="pub-btn pub-btn-link" onClick={onAlterar}>Alterar resposta</button>
      </div>
    </section>
  );
}
