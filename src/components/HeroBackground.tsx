import React, { useState } from 'react';

// Cena 0 — Colheitadeira em campo dourado (Telemetria/Frotas)
import h0Webp1600 from '../assets/hero/hero-2-1600.webp';
import h0Webp824 from '../assets/hero/hero-2-824.webp';
import h0Jpg1600 from '../assets/hero/hero-2-1600.jpg';
import h0Jpg824 from '../assets/hero/hero-2-824.jpg';
import h0Lqip from '../assets/hero/hero-2-lqip.jpg';

// Cena 1 — Fileiras verdes em perspectiva (Satélite/NDVI)
import h1Webp1600 from '../assets/hero/hero-3-1600.webp';
import h1Webp824 from '../assets/hero/hero-3-824.webp';
import h1Jpg1600 from '../assets/hero/hero-3-1600.jpg';
import h1Jpg824 from '../assets/hero/hero-3-824.jpg';
import h1Lqip from '../assets/hero/hero-3-lqip.jpg';

// Cena 2 — Lavoura aérea com pivôs (Financeiro/Gestão)
import h2Webp1600 from '../assets/hero/hero-1-1600.webp';
import h2Webp824 from '../assets/hero/hero-1-824.webp';
import h2Jpg1600 from '../assets/hero/hero-1-1600.jpg';
import h2Jpg824 from '../assets/hero/hero-1-824.jpg';
import h2Lqip from '../assets/hero/hero-1-lqip.jpg';

// Cena 3 — Lavoura noturna sob a lua (Operação 24/7)
import h3Webp1600 from '../assets/hero/hero-4-1600.webp';
import h3Webp824 from '../assets/hero/hero-4-824.webp';
import h3Jpg1600 from '../assets/hero/hero-4-1600.jpg';
import h3Jpg824 from '../assets/hero/hero-4-824.jpg';
import h3Lqip from '../assets/hero/hero-4-lqip.jpg';

interface HeroScene {
  alt: string;
  webp1600: string;
  webp824: string;
  jpg1600: string;
  jpg824: string;
  lqip: string;
}

// Ordem alinhada 1:1 com os slides de conteúdo do hero da landing.
const SCENES: HeroScene[] = [
  {
    alt: 'Colheitadeira trabalhando em lavoura dourada ao pôr do sol',
    webp1600: h0Webp1600, webp824: h0Webp824, jpg1600: h0Jpg1600, jpg824: h0Jpg824, lqip: h0Lqip,
  },
  {
    alt: 'Fileiras de plantas verdes em perspectiva com névoa matinal',
    webp1600: h1Webp1600, webp824: h1Webp824, jpg1600: h1Jpg1600, jpg824: h1Jpg824, lqip: h1Lqip,
  },
  {
    alt: 'Lavoura aérea com pivôs de irrigação circulares sob luz dourada',
    webp1600: h2Webp1600, webp824: h2Webp824, jpg1600: h2Jpg1600, jpg824: h2Jpg824, lqip: h2Lqip,
  },
  {
    alt: 'Lavoura noturna com pivôs sob a lua e a Via Láctea',
    webp1600: h3Webp1600, webp824: h3Webp824, jpg1600: h3Jpg1600, jpg824: h3Jpg824, lqip: h3Lqip,
  },
];

// Pré-carregamento responsivo da primeira cena (descoberta antecipada pelo navegador)
if (typeof document !== 'undefined') {
  const first = SCENES[0];
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.type = 'image/webp';
  link.imageSrcset = `${first.webp824} 824w, ${first.webp1600} 1600w`;
  link.imageSizes = '100vw';
  document.head.appendChild(link);
}

interface HeroBackgroundProps {
  /** Índice da cena ativa (controlado pelo pai, sincronizado com o carrossel) */
  active: number;
  /** Duração do crossfade (ms) */
  fadeMs?: number;
  className?: string;
}

/**
 * Fundo fotográfico com crossfade e blur-up (LQIP) entre cenas reais do agro.
 * Controlado via `active`; usa <picture> + srcset (WebP responsivo, JPG fallback).
 */
export const HeroBackground: React.FC<HeroBackgroundProps> = ({
  active,
  fadeMs = 2000,
  className = '',
}) => {
  const [loaded, setLoaded] = useState<boolean[]>(() => SCENES.map(() => false));

  const markLoaded = (idx: number) =>
    setLoaded((prev) => (prev[idx] ? prev : prev.map((v, i) => (i === idx ? true : v))));

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {SCENES.map((scene, idx) => (
        <div
          key={idx}
          className="absolute inset-0 transition-opacity ease-in-out"
          style={{ opacity: idx === active ? 1 : 0, transitionDuration: `${fadeMs}ms` }}
        >
          {/* Placeholder LQIP borrado — some quando a imagem nítida carrega */}
          <img
            src={scene.lqip}
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover scale-110 blur-lg transition-opacity duration-700 ${
              loaded[idx] ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <picture className="absolute inset-0">
            <source
              type="image/webp"
              srcSet={`${scene.webp824} 824w, ${scene.webp1600} 1600w`}
              sizes="100vw"
            />
            <img
              src={scene.jpg1600}
              srcSet={`${scene.jpg824} 824w, ${scene.jpg1600} 1600w`}
              sizes="100vw"
              alt={scene.alt}
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
              onLoad={() => markLoaded(idx)}
              className={`h-full w-full object-cover transition-opacity duration-700 ${
                loaded[idx] ? 'opacity-100' : 'opacity-0'
              } ${idx === active ? 'agro-kenburns' : ''}`}
            />
          </picture>
        </div>
      ))}
    </div>
  );
};

export default HeroBackground;
