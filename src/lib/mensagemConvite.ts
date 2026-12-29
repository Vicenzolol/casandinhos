// Texto do convite enviado pelo WhatsApp. Muda conforme o convite é de uma pessoa só ou de várias.
import { casamento, inicioCasamento, prazoConfirmacao, temHorario } from '../data/casamento';
import type { ConviteAdmin } from './convitesApi';

const data = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo',
}).format(inicioCasamento).replace(/^./, c => c.toUpperCase());

const juntarNomes = (nomes: string[]) =>
  nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;

export function mensagemDoConvite({ user, senha, pessoas }: Pick<ConviteAdmin, 'user' | 'senha' | 'pessoas'>, origem: string) {
  const varios = pessoas.length > 1;
  const titular = pessoas.find(p => p.titular)?.nome ?? user.nome;
  const link = `${origem}/convite?nome=${user.login.replace(/ /g, '-')}`;
  const prazo = prazoConfirmacao ? ` até *${prazoConfirmacao}*` : '';

  return [
    `Oi, ${user.nome}! 💙`,
    '',
    `Com a bênção de Deus e dos nossos pais, nós vamos nos casar! E esse dia só vai ser completo com ${varios ? 'vocês' : 'você'} ao nosso lado.`,
    '',
    `📅 ${data}${temHorario ? `, às ${casamento.horario}` : ''}`,
    `📍 ${casamento.local.nome}, ${casamento.local.cidade}`,
    '',
    ...(varios ? [`Este convite é para: ${juntarNomes(pessoas.map(p => p.nome))}.`, ''] : []),
    `Abra o convite e confirme ${varios ? 'a presença de vocês' : 'sua presença'}${prazo}:`,
    link,
    '',
    `Nome: *${user.login}*`,
    `Senha: *${senha}*`,
    '',
    ...(varios ? [`${titular}, é você quem confirma por todos: é só entrar e marcar quem vai. 😊`, ''] : []),
    'Com carinho,',
    casamento.noivos,
  ].join('\n');
}
