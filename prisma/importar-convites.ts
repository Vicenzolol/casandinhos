// Cria os convites a partir de um arquivo de texto (fora do git: o repositório é público).
// Uso: npm run convites:importar -- [arquivo]      (padrão: prisma/convites-lista.txt)
//
// Formato, uma linha por convite; a primeira pessoa é a responsável pela confirmação:
//   # Nome da lista
//   Nome do convite | nome de acesso | Pessoa 1, Pessoa 2 (criança), Pessoa 3
//
// Pode rodar de novo: convites com um nome de acesso já existente não são alterados.
import 'dotenv/config';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';
import { gerarSenhaConvite, hashPassword, normalizarNome } from '../src/lib/auth';

const prisma = new PrismaClient();

function lerLista(arquivo: string) {
  let grupo = 'Convidados';
  const convites: { grupo: string; nome: string; login: string; pessoas: { nome: string; titular: boolean; pedirIdade: boolean }[] }[] = [];

  fs.readFileSync(arquivo, 'utf-8').split(/\r?\n/).forEach((bruta, i) => {
    const linha = bruta.trim();
    if (!linha) return;
    if (linha.startsWith('#')) {
      grupo = linha.slice(1).trim();
      return;
    }
    const [nome, login, lista] = linha.split('|').map(p => p.trim());
    if (!nome || !login || !lista) throw new Error(`Linha ${i + 1} fora do formato: ${linha}`);
    convites.push({
      grupo,
      nome,
      login: normalizarNome(login),
      pessoas: lista.split(',').map(p => p.trim()).filter(Boolean).map((p, ordem) => ({
        nome: p.replace(/\s*\(criança\)$/i, ''),
        titular: ordem === 0,
        pedirIdade: /\(criança\)$/i.test(p)
      }))
    });
  });

  const logins = convites.map(c => c.login);
  const repetido = logins.find((l, i) => logins.indexOf(l) !== i);
  if (repetido) throw new Error(`Nome de acesso repetido: ${repetido}`);
  return convites;
}

async function main() {
  const convites = lerLista(process.argv[2] || 'prisma/convites-lista.txt');
  let criados = 0;

  for (const { grupo, nome, login, pessoas } of convites) {
    if (await prisma.user.findUnique({ where: { login } })) {
      console.log(`↷ ${nome}: já existe, mantido como está`);
      continue;
    }
    const senha = gerarSenhaConvite(login);
    await prisma.convite.create({
      data: {
        senha,
        grupo,
        user: { create: { nome, login, senha: await hashPassword(senha) } },
        pessoas: { create: pessoas }
      }
    });
    criados++;
  }

  console.log(`✅ ${criados} convite(s) criado(s) de ${convites.length} na lista (${convites.reduce((s, c) => s + c.pessoas.length, 0)} pessoas)`);
}

main()
  .catch(e => {
    console.error('❌', e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
