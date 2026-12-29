// Cadastra as perguntas do quiz a partir de um arquivo de texto (fora do git: o repositório é
// público e as respostas ficam nele). Só roda com o quiz vazio, então nunca apaga nem duplica.
// Uso: npm run quiz:importar -- [arquivo]      (padrão: prisma/quiz-lista.txt)
// Em outro banco: DOTENV_CONFIG_PATH=.env.producao npm run quiz:importar
//
// Formato, uma linha por pergunta; o * marca a opção certa:
//   Pergunta? | Opção 1 | * Opção 2 | Opção 3
import 'dotenv/config';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function lerPerguntas(arquivo: string) {
  return fs.readFileSync(arquivo, 'utf-8').split(/\r?\n/).filter(l => l.trim()).map((linha, ordem) => {
    const [pergunta, ...brutas] = linha.split('|').map(p => p.trim());
    const correta = brutas.findIndex(o => o.startsWith('*'));
    const opcoes = brutas.map(o => o.replace(/^\*\s*/, ''));
    if (!pergunta || opcoes.length < 2 || opcoes.length > 6 || opcoes.some(o => !o)
      || brutas.filter(o => o.startsWith('*')).length !== 1) {
      throw new Error(`Linha ${ordem + 1} fora do formato: ${linha}`);
    }
    return { pergunta, opcoes, correta, ordem };
  });
}

async function main() {
  const perguntas = lerPerguntas(process.argv[2] || 'prisma/quiz-lista.txt');
  const existentes = await prisma.quizPergunta.count();
  if (existentes) throw new Error(`O quiz já tem ${existentes} pergunta(s). Nada foi alterado.`);
  await prisma.quizPergunta.createMany({ data: perguntas });
  console.log(`${perguntas.length} perguntas cadastradas.`);
}

main()
  .catch(e => { console.error(e.message); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
