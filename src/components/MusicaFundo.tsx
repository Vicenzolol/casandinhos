// Música ambiente do site: player do YouTube fora da tela + botão para ligar/desligar.
// Fica fora das rotas (App.tsx), então continua tocando quando a pessoa troca de página.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Play, Volume2 } from 'lucide-react';
import { casamento } from '../data/casamento';
import '../styles/MusicaFundo.css';

interface PlayerYT {
  playVideo(): void;
  pauseVideo(): void;
  setVolume(volume: number): void;
  destroy(): void;
}

interface ApiYT {
  Player: new (iframe: HTMLIFrameElement, opcoes: {
    events: {
      onReady: () => void;
      onStateChange: (e: { data: number }) => void;
      onError: () => void;
    };
  }) => PlayerYT;
}

declare global {
  interface Window {
    YT?: ApiYT;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const TERMINOU = 0;
const TOCANDO = 1;
const PAUSADO = 2;

const CHAVE = 'casandinhos:musica';

// O iPhone/iPad ignora o volume definido pelo site (tocaria alto). Lá a música só começa
// quando a pessoa aperta o botão. O iPad se identifica como Mac, por isso o teste de toque.
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);

function foiDesligada() {
  try {
    return localStorage.getItem(CHAVE) === 'desligada';
  } catch {
    return false;
  }
}

function lembrar(ligada: boolean) {
  try {
    localStorage.setItem(CHAVE, ligada ? 'ligada' : 'desligada');
  } catch {
    // segue sem lembrar
  }
}

let api: Promise<ApiYT> | null = null;

function carregarApi() {
  api ??= new Promise<ApiYT>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      api = null;
      reject(new Error('YouTube indisponível'));
    };
    document.head.appendChild(script);
  });
  return api;
}

export function MusicaFundo() {
  const { pathname } = useLocation();
  // Os telões ficam na festa, que já tem o próprio som
  if (/\/telao\/?$/.test(pathname)) return null;
  return <Tocador />;
}

function Tocador() {
  const [ligada, setLigada] = useState(() => !foiDesligada() && !IOS);
  const [carregar, setCarregar] = useState(() => !foiDesligada());
  const [tocando, setTocando] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const player = useRef<PlayerYT | null>(null);
  const ligadaRef = useRef(ligada);

  const tocar = useCallback(() => {
    player.current?.setVolume(casamento.musica.volume);
    player.current?.playVideo();
  }, []);

  useEffect(() => {
    const alvo = caixa.current;
    if (!carregar || !alvo) return;
    let cancelado = false;
    let criado: PlayerYT | undefined;

    carregarApi().then(YT => {
      if (cancelado) return;
      const { youtubeId } = casamento.musica;
      const iframe = document.createElement('iframe');
      iframe.title = 'Música de fundo';
      iframe.tabIndex = -1;
      iframe.allow = 'autoplay; encrypted-media';
      // O servidor manda "no-referrer"; sem a origem, o YouTube recusa o player (erro 153)
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.src = `https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&controls=0&disablekb=1&playsinline=1`
        + `&loop=1&playlist=${youtubeId}&origin=${encodeURIComponent(window.location.origin)}`;
      alvo.replaceChildren(iframe);

      criado = new YT.Player(iframe, {
        events: {
          onReady: () => {
            if (cancelado) return;
            player.current = criado!;
            if (ligadaRef.current) tocar();
          },
          onStateChange: ({ data }) => {
            if (cancelado) return;
            if (data === TOCANDO) {
              setTocando(true);
              if (!ligadaRef.current) player.current?.pauseVideo();
            }
            if (data === PAUSADO || data === TERMINOU) setTocando(false);
          },
          onError: () => !cancelado && setFalhou(true),
        },
      });
    }).catch(() => !cancelado && setFalhou(true));

    return () => {
      cancelado = true;
      player.current = null;
      try { criado?.destroy(); } catch { /* o iframe já saiu da página */ }
      alvo.replaceChildren();
    };
  }, [carregar, tocar]);

  // Os navegadores só liberam som depois de um toque ou tecla: tenta de novo até começar
  useEffect(() => {
    if (!ligada || tocando) return;
    const tentar = (e: Event) => {
      if (!botao.current?.contains(e.target as Node)) tocar();
    };
    const eventos = ['click', 'touchend', 'keydown'] as const;
    eventos.forEach(ev => document.addEventListener(ev, tentar, true));
    return () => eventos.forEach(ev => document.removeEventListener(ev, tentar, true));
  }, [ligada, tocando, tocar]);

  // Não segue tocando com a aba escondida ou o celular bloqueado
  useEffect(() => {
    const aoTrocar = () => {
      if (document.hidden) player.current?.pauseVideo();
      else if (ligadaRef.current) tocar();
    };
    document.addEventListener('visibilitychange', aoTrocar);
    return () => document.removeEventListener('visibilitychange', aoTrocar);
  }, [tocar]);

  const alternar = () => {
    const nova = !tocando;
    ligadaRef.current = nova;
    setLigada(nova);
    lembrar(nova);
    if (nova) {
      setCarregar(true);
      tocar();
    } else {
      player.current?.pauseVideo();
    }
  };

  if (falhou) return null;

  const rotulo = tocando ? 'Desligar a música' : 'Tocar música';
  const Icone = tocando ? Volume2 : Play;

  return (
    <>
      <div ref={caixa} className="musica-player" aria-hidden="true" />
      <button ref={botao} type="button" className={`musica-botao ${tocando ? '' : 'parada'}`} onClick={alternar} aria-label={rotulo} title={rotulo}>
        <Icone size={20} aria-hidden="true" />
        {!tocando && <span>{rotulo}</span>}
      </button>
    </>
  );
}
