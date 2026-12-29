import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

export interface JWTPayload {
  userId: number;
  isAdmin: boolean;
}

// Lido sob demanda para não depender da ordem de carregamento do dotenv
function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET não configurado');
  }
  return secret;
}

// Convidados ficam logados por muito tempo (o token é renovado a cada visita)
const EXPIRACAO_CONVIDADO = '365d';
const EXPIRACAO_ADMIN = '30d';

// Hash da senha
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Verificar senha
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Gerar JWT token
export function generateToken(payload: JWTPayload): string {
  const { userId, isAdmin } = payload;
  return jwt.sign({ userId, isAdmin }, getSecret(), {
    expiresIn: isAdmin ? EXPIRACAO_ADMIN : EXPIRACAO_CONVIDADO
  });
}

// Verificar JWT token
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, getSecret()) as JWTPayload;
  } catch {
    return null;
  }
}

// Senha fácil de ditar/digitar: sem caracteres ambíguos (0/O, 1/l/I)
export function gerarSenha(tamanho = 8): string {
  const alfabeto = 'abcdefghjkmnpqrstuvwxyz23456789';
  let senha = '';
  for (let i = 0; i < tamanho; i++) {
    senha += alfabeto[crypto.randomInt(alfabeto.length)];
  }
  return senha;
}

// Senha dos convites: o primeiro nome do acesso embaralhado + 3 números (fulano -> nalufo482).
// Os números ficam porque só as letras seriam fáceis de adivinhar para quem sabe o nome.
export function gerarSenhaConvite(login: string): string {
  const nome = normalizarNome(login).split(' ')[0];
  const letras = [...nome];
  // Algumas tentativas para não sair o próprio nome (nomes como "aa" não têm outra ordem)
  for (let tentativa = 0; tentativa < 10 && letras.join('') === nome; tentativa++) {
    for (let i = letras.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [letras[i], letras[j]] = [letras[j], letras[i]];
    }
  }
  return `${letras.join('')}${crypto.randomInt(100, 1000)}`;
}

// "José Fulano", "jose-fulano" e " JOSE  FULANO " viram "jose fulano"
export function normalizarNome(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

// O teclado do celular costuma pôr maiúscula, acento e espaço
export function normalizarSenhaConvite(texto: string): string {
  return normalizarNome(texto).replace(/ /g, '');
}
