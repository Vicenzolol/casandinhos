// Menu do topo, igual em todas as páginas dos convidados
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { LINKS } from '../data/links';

interface MenuProps {
  // Página de presentes: volta para a lista mesmo já estando nela
  onPresentes?: () => void;
  // Falso quando outra aba da página de presentes está aberta ("Meus presentes")
  presentesAtivo?: boolean;
  // Itens extras vão no fim, para os links não mudarem de lugar
  children?: ReactNode;
}

export function MenuConvidado({ onPresentes, presentesAtivo = true, children }: MenuProps) {
  const { pathname } = useLocation();
  const nav = useRef<HTMLElement>(null);
  // A home (/) é a lista de presentes
  const atual = pathname.replace(/\/+$/, '') || '/presentes';

  // No celular o menu desliza: deixa a página atual à vista
  useEffect(() => {
    const el = nav.current;
    const ativo = el?.querySelector<HTMLElement>('.ativo');
    if (!el || !ativo) return;
    const caixa = el.getBoundingClientRect();
    const item = ativo.getBoundingClientRect();
    el.scrollLeft += item.left + item.width / 2 - (caixa.left + caixa.width / 2);
  }, [atual, presentesAtivo]);

  return (
    <nav ref={nav} className="pub-nav" aria-label="Principal">
      {LINKS.map(({ to, rotulo }) => {
        const ativo = to === atual && (to !== '/presentes' || presentesAtivo);
        return (
          <Link
            key={to}
            to={to}
            className={ativo ? 'ativo' : ''}
            aria-current={ativo ? 'page' : undefined}
            onClick={to === '/presentes' ? onPresentes : undefined}
          >
            {rotulo}
          </Link>
        );
      })}
      {children}
    </nav>
  );
}
