// Convites por família: acesso com nome + senha simples, confirmação de presença (RSVP)
// e a gestão dos convites no painel dos noivos.
import type { Express, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import {
  gerarSenhaConvite, hashPassword, normalizarNome, normalizarSenhaConvite, verifyPassword
} from '../lib/auth';

type Validar = <T extends z.ZodTypeAny>(schema: T, data: unknown, res: Response) => z.infer<T> | undefined;

interface Dependencias {
  validar: Validar;
  parseId: (value: string, res: Response) => number | undefined;
  authenticateToken: RequestHandler;
  requireAdmin: RequestHandler;
  escritaLimiter: RequestHandler;
}

type RequisicaoLogada = Request & { user?: { userId: number } };

// ===== Schemas =====

const STATUS = ['pendente', 'vai', 'nao'] as const;
const idadeSchema = z.number({ invalid_type_error: 'Informe a idade' }).int('Idade inválida').min(0, 'Idade inválida').max(18, 'Idade inválida');
const nomeSchema = z.string().trim().min(1, 'Nome é obrigatório').max(120);

const respostaSchema = z.object({
  respostas: z.array(z.object({
    pessoaId: z.number().int(),
    vai: z.boolean(),
    idade: idadeSchema.nullish()
  })).min(1).max(50)
});

const conviteSchema = z.object({
  nome: nomeSchema,
  login: z.string().transform(normalizarNome).pipe(z.string().min(1, 'Informe o nome de acesso').max(120)),
  grupo: z.string().trim().min(1, 'Informe a lista').max(60),
  pessoas: z.array(z.object({
    id: z.number().int().optional(),
    nome: nomeSchema,
    titular: z.boolean(),
    pedirIdade: z.boolean(),
    // Só vêm quando os noivos mexeram: não sobrescreve uma resposta que chegou no meio da edição
    status: z.enum(STATUS).optional(),
    idade: idadeSchema.nullable().optional()
  })).min(1, 'O convite precisa de pelo menos uma pessoa').max(50)
    .refine(p => p.filter(x => x.titular).length === 1, 'Escolha uma pessoa como responsável pelo convite'),
  removidas: z.array(z.number().int()).max(50).default([])
});

const enviadoSchema = z.object({ enviado: z.boolean() });
const pedirIdadeSchema = z.object({ pedirIdade: z.boolean() });

const pessoasOrdenadas = { orderBy: [{ titular: 'desc' as const }, { id: 'asc' as const }] };
const incluirPainel = {
  user: { select: { nome: true, login: true, _count: { select: { reservas: true } } } },
  pessoas: pessoasOrdenadas
};

// ===== Acesso =====

// Aceita o nome de acesso, o nome do convite ou o nome do responsável. Se houver dois
// convidados com o mesmo nome (ex.: dois Lorenzos), a senha decide qual é o convite.
export async function buscarAcessoDeConvite(login: string, senha: string) {
  const nome = normalizarNome(login);
  if (!nome) return null;

  const acessos = await prisma.user.findMany({
    where: { isAdmin: false, convite: { isNot: null } },
    include: { convite: { select: { pessoas: { where: { titular: true }, select: { nome: true } } } } }
  });
  const senhaNormalizada = normalizarSenhaConvite(senha);

  for (const { convite, ...user } of acessos) {
    const nomes = [user.login ?? '', user.nome, ...(convite?.pessoas.map(p => p.nome) ?? [])];
    if (!nomes.some(n => normalizarNome(n) === nome)) continue;
    if (await verifyPassword(senhaNormalizada, user.senha)) return user;
  }
  return null;
}

export function registrarConvites(app: Express, { validar, parseId, authenticateToken, requireAdmin, escritaLimiter }: Dependencias) {
  const admin = [authenticateToken, requireAdmin];

  // ===== CONVIDADO =====

  const conviteDoConvidado = async (userId: number) => {
    const convite = await prisma.convite.findUnique({
      where: { userId },
      select: {
        respondidoEm: true,
        user: { select: { nome: true } },
        pessoas: {
          ...pessoasOrdenadas,
          select: { id: true, nome: true, titular: true, pedirIdade: true, idade: true, status: true }
        }
      }
    });
    return convite && { nome: convite.user.nome, respondidoEm: convite.respondidoEm, pessoas: convite.pessoas };
  };

  app.get('/api/me/convite', authenticateToken, async (req: RequisicaoLogada, res) => {
    const convite = await conviteDoConvidado(req.user!.userId);
    if (!convite) return res.status(404).json({ success: false, error: 'Este acesso não tem um convite' });
    res.json({ success: true, convite });
  });

  app.put('/api/me/convite', escritaLimiter, authenticateToken, async (req: RequisicaoLogada, res) => {
    const dados = validar(respostaSchema, req.body, res);
    if (!dados) return;

    const convite = await prisma.convite.findUnique({
      where: { userId: req.user!.userId },
      include: { pessoas: true }
    });
    if (!convite) return res.status(404).json({ success: false, error: 'Este acesso não tem um convite' });

    // Todas as pessoas do convite, e só elas
    const respostas = new Map(dados.respostas.map(r => [r.pessoaId, r]));
    if (respostas.size !== convite.pessoas.length || convite.pessoas.some(p => !respostas.has(p.id))) {
      return res.status(409).json({ success: false, error: 'O convite foi atualizado pelos noivos. Recarregue a página e responda de novo.' });
    }
    const semIdade = convite.pessoas.find(p => p.pedirIdade && respostas.get(p.id)!.vai && respostas.get(p.id)!.idade == null);
    if (semIdade) return res.status(400).json({ success: false, error: `Informe a idade de ${semIdade.nome}` });

    await prisma.$transaction([
      ...convite.pessoas.map(p => {
        const r = respostas.get(p.id)!;
        return prisma.pessoa.update({
          where: { id: p.id },
          data: { status: r.vai ? 'vai' : 'nao', ...(p.pedirIdade && r.vai ? { idade: r.idade } : {}) }
        });
      }),
      prisma.convite.update({ where: { id: convite.id }, data: { respondidoEm: new Date() } })
    ]);

    res.json({ success: true, convite: await conviteDoConvidado(req.user!.userId) });
  });

  // ===== PAINEL =====

  app.get('/api/admin/convites', ...admin, async (_req, res) => {
    const convites = await prisma.convite.findMany({
      include: incluirPainel,
      orderBy: [{ grupo: 'asc' }, { id: 'asc' }]
    });
    res.json({ success: true, convites });
  });

  const loginEmUso = async (login: string, userId?: number) => {
    const existente = await prisma.user.findUnique({ where: { login } });
    return existente !== null && existente.id !== userId;
  };
  const erroLogin = { success: false, error: 'Já existe um convite com este nome de acesso' };

  app.post('/api/admin/convites', ...admin, async (req, res) => {
    const dados = validar(conviteSchema, req.body, res);
    if (!dados) return;
    if (await loginEmUso(dados.login)) return res.status(409).json(erroLogin);

    const senha = gerarSenhaConvite(dados.login);
    const convite = await prisma.convite.create({
      data: {
        senha,
        grupo: dados.grupo,
        user: { create: { nome: dados.nome, login: dados.login, senha: await hashPassword(senha) } },
        pessoas: { create: dados.pessoas.map(({ nome, titular, pedirIdade, status, idade }) => ({ nome, titular, pedirIdade, status, idade })) }
      }
    });
    res.status(201).json({ success: true, id: convite.id });
  });

  app.put('/api/admin/convites/:id', ...admin, async (req, res) => {
    const id = parseId(req.params.id, res);
    if (id === undefined) return;
    const dados = validar(conviteSchema, req.body, res);
    if (!dados) return;

    const convite = await prisma.convite.findUnique({ where: { id } });
    if (!convite) return res.status(404).json({ success: false, error: 'Convite não encontrado' });
    if (await loginEmUso(dados.login, convite.userId)) return res.status(409).json(erroLogin);

    await prisma.convite.update({
      where: { id },
      data: {
        grupo: dados.grupo,
        user: { update: { nome: dados.nome, login: dados.login } },
        pessoas: {
          deleteMany: { id: { in: dados.removidas } },
          update: dados.pessoas.flatMap(({ id: pessoaId, ...p }) => (pessoaId ? [{ where: { id: pessoaId }, data: p }] : [])),
          create: dados.pessoas.flatMap(({ id: pessoaId, ...p }) => (pessoaId ? [] : [p]))
        }
      }
    });
    res.json({ success: true });
  });

  app.post('/api/admin/convites/:id/senha', ...admin, async (req, res) => {
    const id = parseId(req.params.id, res);
    if (id === undefined) return;
    const { user } = await prisma.convite.findUniqueOrThrow({ where: { id }, include: { user: true } });
    const senha = gerarSenhaConvite(user.login ?? user.nome);
    await prisma.convite.update({
      where: { id },
      data: { senha, user: { update: { senha: await hashPassword(senha) } } }
    });
    res.json({ success: true, senha });
  });

  app.patch('/api/admin/convites/:id', ...admin, async (req, res) => {
    const id = parseId(req.params.id, res);
    if (id === undefined) return;
    const dados = validar(enviadoSchema, req.body, res);
    if (!dados) return;
    await prisma.convite.update({ where: { id }, data: { enviadoEm: dados.enviado ? new Date() : null } });
    res.json({ success: true });
  });

  // Apaga o acesso junto; as pessoas e os presentes escolhidos caem em cascata
  app.delete('/api/admin/convites/:id', ...admin, async (req, res) => {
    const id = parseId(req.params.id, res);
    if (id === undefined) return;
    const convite = await prisma.convite.findUniqueOrThrow({ where: { id } });
    await prisma.user.delete({ where: { id: convite.userId, isAdmin: false } });
    res.json({ success: true });
  });

  app.patch('/api/admin/pessoas/:id', ...admin, async (req, res) => {
    const id = parseId(req.params.id, res);
    if (id === undefined) return;
    const dados = validar(pedirIdadeSchema, req.body, res);
    if (!dados) return;
    await prisma.pessoa.update({ where: { id }, data: dados });
    res.json({ success: true });
  });
}
