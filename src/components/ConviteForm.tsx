// Criar ou editar um convite: nome, acesso e as pessoas da família
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { convitesApi, type ConviteAdmin, type Pessoa, type StatusPessoa } from '../lib/convitesApi';
import { formatarIdade, IDADES } from '../lib/formatar';
import { Modal } from './Modal';

interface ConviteFormProps {
  convite?: ConviteAdmin;
  grupos: string[];
  onClose: () => void;
  onSalvo: () => void;
}

type Linha = Omit<Pessoa, 'id'> & { chave: number; id?: number };

export function ConviteForm({ convite, grupos, onClose, onSalvo }: ConviteFormProps) {
  const [nome, setNome] = useState(convite?.user.nome ?? '');
  const [login, setLogin] = useState(convite?.user.login ?? '');
  const [grupo, setGrupo] = useState(convite?.grupo ?? grupos[0] ?? '');
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    convite?.pessoas.map(p => ({ ...p, chave: p.id })) ?? [novaLinha(true)]);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const mudar = (chave: number, mudanca: Partial<Linha>) =>
    setLinhas(atual => atual.map(l => (l.chave === chave ? { ...l, ...mudanca } : l)));

  const remover = (chave: number) => setLinhas(atual => {
    const restantes = atual.filter(l => l.chave !== chave);
    return restantes.some(l => l.titular) ? restantes : restantes.map((l, i) => ({ ...l, titular: i === 0 }));
  });

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro('');
    const dados = {
      nome,
      login,
      grupo,
      pessoas: linhas.map(({ id, nome: nomePessoa, titular, pedirIdade, status, idade }) => {
        const antes = convite?.pessoas.find(p => p.id === id);
        return {
          ...(id ? { id } : {}),
          nome: nomePessoa,
          titular,
          pedirIdade,
          ...(antes?.status !== status ? { status } : {}),
          ...(antes?.idade !== idade ? { idade } : {}),
        };
      }),
      removidas: convite?.pessoas.filter(p => !linhas.some(l => l.id === p.id)).map(p => p.id) ?? [],
    };
    const r = convite ? await convitesApi.atualizar(convite.id, dados) : await convitesApi.criar(dados);
    setSalvando(false);
    if (r.success) onSalvo();
    else setErro(r.error || 'Não foi possível salvar');
  };

  return (
    <Modal titulo={convite ? 'Editar convite' : 'Novo convite'} onClose={onClose} largura="grande">
      <form className="pub-form" onSubmit={salvar}>
        <div className="cvt-form-campos">
          <label>
            Nome do convite
            <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Fulano e família" required maxLength={120} />
          </label>
          <label>
            Nome de acesso
            <input value={login} onChange={e => setLogin(e.target.value)} placeholder="fulano" required maxLength={120} />
          </label>
          <label>
            Lista
            <input value={grupo} onChange={e => setGrupo(e.target.value)} list="cvt-grupos" required maxLength={60} />
            <datalist id="cvt-grupos">{grupos.map(g => <option key={g} value={g} />)}</datalist>
          </label>
        </div>

        <h3>Pessoas ({linhas.length})</h3>
        <ul className="cvt-form-pessoas">
          {linhas.map(l => (
            <li key={l.chave}>
              <input aria-label="Nome da pessoa" value={l.nome} onChange={e => mudar(l.chave, { nome: e.target.value })} placeholder="Nome" required maxLength={120} />
              <select className="cvt-select" aria-label={`Resposta de ${l.nome}`} value={l.status} onChange={e => mudar(l.chave, { status: e.target.value as StatusPessoa })}>
                <option value="pendente">Sem resposta</option>
                <option value="vai">Vai</option>
                <option value="nao">Não vai</option>
              </select>
              <label className="cvt-marcar">
                <input type="radio" name="titular" checked={l.titular} onChange={() => setLinhas(atual => atual.map(x => ({ ...x, titular: x.chave === l.chave })))} />
                Responde
              </label>
              <label className="cvt-marcar">
                <input type="checkbox" checked={l.pedirIdade} onChange={e => mudar(l.chave, { pedirIdade: e.target.checked })} />
                Criança
              </label>
              {l.pedirIdade && (
                <select className="cvt-select" aria-label={`Idade de ${l.nome}`} value={l.idade ?? ''} onChange={e => mudar(l.chave, { idade: e.target.value === '' ? null : Number(e.target.value) })}>
                  <option value="">Idade?</option>
                  {IDADES.map(i => <option key={i} value={i}>{formatarIdade(i)}</option>)}
                </select>
              )}
              <button type="button" className="pub-btn-icone" disabled={linhas.length === 1} aria-label={`Tirar ${l.nome || 'pessoa'} do convite`} title="Tirar do convite" onClick={() => remover(l.chave)}>
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="pub-btn pub-btn-secundario cvt-adicionar" onClick={() => setLinhas(atual => [...atual, novaLinha(false)])}>
          <Plus size={16} aria-hidden="true" /> Adicionar pessoa
        </button>

        {erro && <div className="pub-form-erro" role="alert">{erro}</div>}
        <button type="submit" className="pub-btn pub-btn-primario" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar convite'}</button>
      </form>
    </Modal>
  );
}

let proximaChave = -1; // negativa: nunca repete o id de uma pessoa já salva
const novaLinha = (titular: boolean): Linha =>
  ({ chave: proximaChave--, nome: '', titular, pedirIdade: false, idade: null, status: 'pendente' });
