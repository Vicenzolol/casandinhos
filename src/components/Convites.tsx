// Painel dos noivos: convites por família, lista de pessoas e respostas
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Baby, Copy, Gift, KeyRound, MessageCircle, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useAviso } from '../hooks/useAviso';
import { convitesApi, type ConviteAdmin, type Pessoa } from '../lib/convitesApi';
import { formatarIdade, IDADE_ADULTO } from '../lib/formatar';
import { mensagemDoConvite } from '../lib/mensagemConvite';
import { ConviteForm } from './ConviteForm';
import { Convidados } from './Convidados';
import { Modal } from './Modal';
import '../styles/Publico.css';
import '../styles/Convites.css';

type Visao = 'convites' | 'pessoas';
type Situacao = 'aguardando' | 'incompleto' | 'confirmado' | 'recusado';
type Filtro = 'todos' | 'nao-enviado' | Situacao;

const SITUACOES: Record<Situacao, string> = {
  aguardando: 'Sem resposta',
  incompleto: 'Incompleto',
  confirmado: 'Confirmado',
  recusado: 'Não vão',
};
const FILTROS: Record<Filtro, string> = { todos: 'Todos', 'nao-enviado': 'Não enviados', ...SITUACOES };
const RESPOSTAS: Record<Pessoa['status'], string> = { pendente: 'Sem resposta', vai: 'Vai', nao: 'Não vai' };

function situacaoDe({ pessoas }: ConviteAdmin): Situacao {
  const pendentes = pessoas.filter(p => p.status === 'pendente').length;
  if (pendentes === pessoas.length) return 'aguardando';
  if (pendentes > 0) return 'incompleto';
  return pessoas.some(p => p.status === 'vai') ? 'confirmado' : 'recusado';
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function Convites() {
  const { avisar } = useAviso();
  const [convites, setConvites] = useState<ConviteAdmin[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [visao, setVisao] = useState<Visao>('convites');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState<ConviteAdmin | 'novo' | null>(null);
  const [enviando, setEnviando] = useState<ConviteAdmin | null>(null);

  const carregar = useCallback(async () => {
    const r = await convitesApi.admin();
    if (r.success && r.convites) setConvites(r.convites);
    else avisar(r.error || 'Erro ao carregar convites', 'erro');
    setCarregando(false);
  }, [avisar]);
  useEffect(() => { carregar(); }, [carregar]);

  const executar = async (acao: Promise<{ success: boolean; error?: string }>, sucesso?: string) => {
    const r = await acao;
    if (!r.success) avisar(r.error || 'Não foi possível concluir', 'erro');
    else if (sucesso) avisar(sucesso, 'sucesso');
    await carregar();
  };

  const novaSenha = (c: ConviteAdmin) => {
    if (!window.confirm(`Gerar uma nova senha para ${c.user.nome}? A senha antiga deixa de funcionar.`)) return;
    executar(convitesApi.novaSenha(c.id), 'Senha trocada. Envie o convite de novo.');
  };

  const remover = (c: ConviteAdmin) => {
    const presentes = c.user._count.reservas;
    const aviso = presentes > 0 ? ` Os ${presentes} presente(s) escolhidos voltam para a lista.` : '';
    if (!window.confirm(`Remover o convite de ${c.user.nome} e as ${c.pessoas.length} pessoa(s) dele?${aviso} Isso não pode ser desfeito.`)) return;
    executar(convitesApi.remover(c.id), 'Convite removido');
  };

  const pessoas = convites.flatMap(c => c.pessoas);
  const vao = pessoas.filter(p => p.status === 'vai');
  const criancas = vao.filter(p => p.pedirIdade && (p.idade ?? 0) < IDADE_ADULTO);
  const confirmados = convites.filter(c => situacaoDe(c) === 'confirmado').length;
  const grupos = [...new Set(convites.map(c => c.grupo))];

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim());
    return convites.filter(c =>
      (filtro === 'todos' || (filtro === 'nao-enviado' ? !c.enviadoEm : situacaoDe(c) === filtro))
      && (!termo || [c.user.nome, c.user.login, ...c.pessoas.map(p => p.nome)].some(n => semAcento(n).includes(termo))));
  }, [convites, filtro, busca]);

  if (carregando) return <p className="pub-vazio">Carregando...</p>;

  return (
    <div className="cvt">
      <div className="cvt-topo">
        <h2><Users size={22} aria-hidden="true" /> Convites</h2>
        <button type="button" className="pub-btn pub-btn-primario" onClick={() => setEditando('novo')}>
          <Plus size={16} aria-hidden="true" /> Novo convite
        </button>
      </div>

      <dl className="cvt-totais">
        <Total rotulo="Convites" valor={convites.length} detalhe={`${convites.filter(c => c.enviadoEm).length} enviados`} />
        <Total rotulo="Convites confirmados" valor={confirmados} detalhe={`de ${convites.length}`} />
        <Total rotulo="Pessoas convidadas" valor={pessoas.length} detalhe={grupos.map(g => `${g}: ${contarPessoas(convites, g)}`).join(' · ')} />
        <Total rotulo="Vão" valor={vao.length} detalhe={`${vao.length - criancas.length} adultos · ${criancas.length} crianças`} />
        <Total rotulo="Não vão" valor={pessoas.filter(p => p.status === 'nao').length} />
        <Total rotulo="Sem resposta" valor={pessoas.filter(p => p.status === 'pendente').length} />
      </dl>

      {criancas.length > 0 && (
        <p className="cvt-criancas">
          <Baby size={16} aria-hidden="true" /> Crianças confirmadas: {criancas.map(p => `${p.nome} (${p.idade === null ? 'idade?' : formatarIdade(p.idade)})`).join(', ')}
        </p>
      )}

      <div className="cvt-filtros">
        <div className="cvt-visoes" role="tablist">
          <button type="button" role="tab" aria-selected={visao === 'convites'} className={`pub-chip ${visao === 'convites' ? 'ativo' : ''}`} onClick={() => setVisao('convites')}>Por convite</button>
          <button type="button" role="tab" aria-selected={visao === 'pessoas'} className={`pub-chip ${visao === 'pessoas' ? 'ativo' : ''}`} onClick={() => setVisao('pessoas')}>Por pessoa</button>
        </div>
        <input type="search" className="pub-busca" placeholder="Buscar nome..." aria-label="Buscar nome" value={busca} onChange={e => setBusca(e.target.value)} />
        <select className="cvt-select" aria-label="Filtrar por situação" value={filtro} onChange={e => setFiltro(e.target.value as Filtro)}>
          {Object.entries(FILTROS).map(([id, rotulo]) => <option key={id} value={id}>{rotulo}</option>)}
        </select>
      </div>

      {visiveis.length === 0 && <p className="pub-vazio">Nenhum convite.</p>}

      {grupos.map(grupo => {
        const doGrupo = visiveis.filter(c => c.grupo === grupo);
        if (doGrupo.length === 0) return null;
        return (
          <section key={grupo}>
            <h3 className="cvt-grupo">{grupo} <small>{doGrupo.length} convites · {contarPessoas(doGrupo)} pessoas</small></h3>
            <div className="cvt-tabela-area">
              {visao === 'convites' ? (
                <table className="cvt-tabela">
                  <thead>
                    <tr><th>Convite</th><th>Acesso</th><th>Pessoas</th><th>Situação</th><th>Enviado</th><th><span className="cvt-oculto">Ações</span></th></tr>
                  </thead>
                  <tbody>
                    {doGrupo.map(c => {
                      const situacao = situacaoDe(c);
                      return (
                        <tr key={c.id}>
                          <th scope="row">
                            {c.user.nome}
                            {c.user._count.reservas > 0 && <small className="cvt-presentes"><Gift size={13} aria-hidden="true" /> {c.user._count.reservas} presente(s)</small>}
                          </th>
                          <td className="cvt-acesso">{c.user.login}<br /><code>{c.senha}</code></td>
                          <td>
                            <ul className="cvt-pessoas">
                              {c.pessoas.map(p => (
                                <li key={p.id} className={`cvt-pessoa ${p.status}`} title={RESPOSTAS[p.status]}>
                                  {p.nome}{p.pedirIdade && <> <Baby size={13} aria-label="criança" />{p.idade !== null && ` ${formatarIdade(p.idade)}`}</>}
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td>
                            <span className={`cvt-situacao ${situacao}`}>{SITUACOES[situacao]}</span>
                            {c.respondidoEm && <small>{new Date(c.respondidoEm).toLocaleDateString('pt-BR')}</small>}
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              aria-label={`Convite de ${c.user.nome} enviado`}
                              checked={c.enviadoEm !== null}
                              onChange={e => executar(convitesApi.marcarEnviado(c.id, e.target.checked))}
                            />
                          </td>
                          <td>
                            <div className="cvt-acoes">
                              <button type="button" className="pub-btn pub-btn-secundario" onClick={() => setEnviando(c)}><MessageCircle size={15} aria-hidden="true" /> Mensagem</button>
                              <button type="button" className="pub-btn-icone" aria-label={`Editar ${c.user.nome}`} title="Editar" onClick={() => setEditando(c)}><Pencil size={16} aria-hidden="true" /></button>
                              <button type="button" className="pub-btn-icone" aria-label={`Nova senha para ${c.user.nome}`} title="Nova senha" onClick={() => novaSenha(c)}><KeyRound size={16} aria-hidden="true" /></button>
                              <button type="button" className="pub-btn-icone" aria-label={`Remover ${c.user.nome}`} title="Remover" onClick={() => remover(c)}><Trash2 size={16} aria-hidden="true" /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <table className="cvt-tabela">
                  <thead>
                    <tr><th>#</th><th>Pessoa</th><th>Convite</th><th>Resposta</th><th>Criança (pedir idade)</th><th>Idade</th></tr>
                  </thead>
                  <tbody>
                    {doGrupo.flatMap(c => c.pessoas.map(p => ({ c, p }))).map(({ c, p }, i) => (
                      <tr key={p.id}>
                        <td>{i + 1}</td>
                        <th scope="row">{p.nome}{p.titular && <small>responde pelo convite</small>}</th>
                        <td><button type="button" className="pub-btn-link cvt-link" onClick={() => setEditando(c)}>{c.user.nome}</button></td>
                        <td><span className={`cvt-pessoa ${p.status}`}>{RESPOSTAS[p.status]}</span></td>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`${p.nome} é criança: pedir a idade`}
                            checked={p.pedirIdade}
                            onChange={e => executar(convitesApi.pedirIdade(p.id, e.target.checked))}
                          />
                        </td>
                        <td>{p.pedirIdade && p.idade !== null ? formatarIdade(p.idade) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        );
      })}

      <Convidados />

      {editando && (
        <ConviteForm
          convite={editando === 'novo' ? undefined : editando}
          grupos={grupos}
          onClose={() => setEditando(null)}
          onSalvo={() => { setEditando(null); avisar('Convite salvo', 'sucesso'); carregar(); }}
        />
      )}

      {enviando && (
        <ModalMensagem
          convite={enviando}
          onClose={() => setEnviando(null)}
          onEnviado={() => { if (!enviando.enviadoEm) executar(convitesApi.marcarEnviado(enviando.id, true)); }}
        />
      )}
    </div>
  );
}

const contarPessoas = (convites: ConviteAdmin[], grupo?: string) =>
  convites.reduce((soma, c) => soma + (!grupo || c.grupo === grupo ? c.pessoas.length : 0), 0);

function Total({ rotulo, valor, detalhe }: { rotulo: string; valor: number; detalhe?: string }) {
  return (
    <div>
      <dt>{rotulo}</dt>
      <dd>{valor}{detalhe && <small>{detalhe}</small>}</dd>
    </div>
  );
}

function ModalMensagem({ convite, onClose, onEnviado }: { convite: ConviteAdmin; onClose: () => void; onEnviado: () => void }) {
  const { avisar } = useAviso();
  const [mensagem, setMensagem] = useState(() => mensagemDoConvite(convite, window.location.origin));

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensagem);
      avisar('Mensagem copiada!', 'sucesso');
      onEnviado();
    } catch {
      avisar('Não foi possível copiar. Selecione o texto e copie manualmente.', 'erro');
    }
  };

  return (
    <Modal titulo={`Convite: ${convite.user.nome}`} onClose={onClose} largura="media">
      <div className="pub-form">
        <p className="pub-form-ajuda">
          Pode ajustar o texto antes. No WhatsApp você escolhe o contato. Ao copiar ou abrir, o convite fica marcado como enviado.
        </p>
        <textarea className="conv-mensagem" rows={18} aria-label="Mensagem do convite" value={mensagem} onChange={e => setMensagem(e.target.value)} />
        <div className="conv-modal-acoes">
          <a className="pub-btn pub-btn-whats" href={`https://wa.me/?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noopener noreferrer" onClick={onEnviado}>
            <MessageCircle size={16} aria-hidden="true" /> Abrir no WhatsApp
          </a>
          <button type="button" className="pub-btn pub-btn-secundario" onClick={copiar}><Copy size={16} aria-hidden="true" /> Copiar</button>
        </div>
      </div>
    </Modal>
  );
}
