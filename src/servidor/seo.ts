// O WhatsApp lê só o HTML inicial (não roda o React), então o título e a descrição
// da prévia de cada página são trocados aqui, antes de enviar o index.html.
import { casamento, dataCurta } from '../data/casamento';

const SITE = 'https://casandinhos.vercel.app';

interface Seo {
  titulo: string;
  descricao: string;
  indexar?: boolean;
}

const PAGINAS: Record<string, Seo> = {
  '/convite': {
    titulo: `${casamento.noivos} vão se casar!`,
    descricao: `${dataCurta} · ${casamento.local.cidade}. Este convite é para você: abra e confirme sua presença.`,
    indexar: false,
  },
  '/confirmar': {
    titulo: `Confirme sua presença · ${casamento.noivos}`,
    descricao: `${dataCurta} · ${casamento.local.cidade}. Entre com o nome e a senha do seu convite.`,
    indexar: false,
  },
  '/inicio': {
    titulo: `${casamento.noivos} · ${dataCurta}`,
    descricao: `Data, local e todas as informações do nosso casamento em ${casamento.local.cidade}.`,
  },
};

const escapar = (texto: string) => texto.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function aplicarSeo(html: string, caminho: string): string {
  const rota = caminho.replace(/\/+$/, '');
  const seo = Object.prototype.hasOwnProperty.call(PAGINAS, rota) ? PAGINAS[rota] : undefined;
  if (!seo) return html;

  const titulo = escapar(seo.titulo);
  const descricao = escapar(seo.descricao);
  const metas: Record<string, string> = {
    description: descricao,
    'og:title': titulo,
    'og:description': descricao,
    'og:url': SITE + rota,
    'twitter:title': titulo,
    'twitter:description': descricao,
    'twitter:url': SITE + rota,
    ...(seo.indexar === false ? { robots: 'noindex, nofollow' } : {}),
  };

  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${titulo}</title>`)
    .replace(/(<meta (?:name|property)="([^"]+)" content=")[^"]*(")/g,
      (tag, inicio: string, nome: string, fim: string) => (nome in metas ? inicio + metas[nome] + fim : tag));
}
