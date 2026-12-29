// Tempo de resposta do quiz: "42s" ou "1min 05s"
export function formatarTempo(ms: number) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}min ${String(s % 60).padStart(2, '0')}s`;
}

// Idade das crianças na confirmação de presença (0 = menos de 1 ano; 18 = já conta como adulto)
export const IDADE_ADULTO = 18;
export const IDADES = Array.from({ length: IDADE_ADULTO + 1 }, (_, i) => i);
export function formatarIdade(idade: number) {
  if (idade === 0) return 'menos de 1 ano';
  if (idade >= IDADE_ADULTO) return '18 anos ou mais';
  return `${idade} ${idade === 1 ? 'ano' : 'anos'}`;
}
