// Cliente dos convites: confirmação de presença (convidado) e gestão no painel (noivos)
import { apiRequest } from './api';

export type StatusPessoa = 'pendente' | 'vai' | 'nao';

export interface Pessoa {
  id: number;
  nome: string;
  titular: boolean;     // responde pelo convite
  pedirIdade: boolean;  // criança
  idade: number | null;
  status: StatusPessoa;
}

export interface MeuConvite {
  nome: string;
  respondidoEm: string | null;
  pessoas: Pessoa[];
}

export interface ConviteAdmin {
  id: number;
  senha: string;
  grupo: string;
  enviadoEm: string | null;
  respondidoEm: string | null;
  user: { nome: string; login: string; _count: { reservas: number } };
  pessoas: Pessoa[];
}

export interface ConvitePayload {
  nome: string;
  login: string;
  grupo: string;
  pessoas: (Pick<Pessoa, 'nome' | 'titular' | 'pedirIdade'> & Partial<Pick<Pessoa, 'id' | 'status' | 'idade'>>)[];
  removidas: number[];
}

const json = (body: unknown) => JSON.stringify(body);

export const convitesApi = {
  meu: () => apiRequest<{ convite: MeuConvite }>('/me/convite'),
  responder: (respostas: { pessoaId: number; vai: boolean; idade?: number }[]) =>
    apiRequest<{ convite: MeuConvite }>('/me/convite', { method: 'PUT', body: json({ respostas }) }),

  admin: () => apiRequest<{ convites: ConviteAdmin[] }>('/admin/convites'),
  criar: (dados: ConvitePayload) => apiRequest<{ id: number }>('/admin/convites', { method: 'POST', body: json(dados) }),
  atualizar: (id: number, dados: ConvitePayload) => apiRequest(`/admin/convites/${id}`, { method: 'PUT', body: json(dados) }),
  marcarEnviado: (id: number, enviado: boolean) =>
    apiRequest(`/admin/convites/${id}`, { method: 'PATCH', body: json({ enviado }) }),
  novaSenha: (id: number) => apiRequest<{ senha: string }>(`/admin/convites/${id}/senha`, { method: 'POST' }),
  remover: (id: number) => apiRequest(`/admin/convites/${id}`, { method: 'DELETE' }),
  pedirIdade: (pessoaId: number, pedirIdade: boolean) =>
    apiRequest(`/admin/pessoas/${pessoaId}`, { method: 'PATCH', body: json({ pedirIdade }) }),
};
