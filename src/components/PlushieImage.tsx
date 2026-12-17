import React, { useState } from 'react';
import { PlushieDef, Rarity } from '../types/game';

interface PlushieImageProps {
  plushie: PlushieDef;
  sizeClass?: string;
  className?: string;
  roundedClass?: string;
  silhouette?: boolean;
}

export const PlushieImage: React.FC<PlushieImageProps> = ({
  plushie,
  sizeClass = 'w-24 h-24',
  className = '',
  roundedClass = 'rounded-xl',
  silhouette = false,
}) => {
  const [hasError, setHasError] = useState(false);
  const isMythic = plushie.rarity === Rarity.MITICO;
  const isLegendary = plushie.rarity === Rarity.LEGENDARIO;
  const isEpic = plushie.rarity === Rarity.EPICO;
  const isCommon = plushie.rarity === Rarity.COMUN;

  const ringClass = silhouette
    ? 'ring-1 ring-white/10 bg-slate-900/90'
    : isMythic
      ? 'ring-2 ring-purple-400/90 bg-white shadow-[0_8px_28px_rgba(168,85,247,0.34)]'
      : isLegendary
        ? 'ring-2 ring-rose-500/85 bg-white shadow-[0_8px_24px_rgba(244,63,94,0.28)]'
        : isEpic
          ? 'ring-2 ring-amber-400/80 bg-white shadow-[0_8px_24px_rgba(245,158,11,0.2)]'
          : isCommon
            ? 'ring-2 ring-blue-400/60 bg-white shadow-sm'
            : 'ring-1 ring-slate-300 bg-white shadow-sm';

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center select-none ${sizeClass} ${roundedClass} ${ringClass} ${className}`}
    >
      {!hasError ? (
        <img
          src={plushie.imagePath}
          alt={silhouette ? `Silueta de personaje N.º ${plushie.dexNumber}` : plushie.fullName}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`w-full h-full object-contain p-1.5 transition-all duration-200 ${
            silhouette ? 'brightness-0 invert opacity-20' : ''
          }`}
          draggable={false}
        />
      ) : (
        <div
          className={`w-full h-full flex flex-col items-center justify-center p-2 text-center ${
            silhouette
              ? 'bg-slate-900 text-slate-500'
              : isMythic
                ? 'bg-purple-50 text-purple-900'
                : isLegendary
                  ? 'bg-rose-50 text-rose-900'
                  : isEpic
                    ? 'bg-amber-50 text-amber-900'
                    : 'bg-slate-100 text-slate-800'
          }`}
        >
          <svg
            viewBox="0 0 48 48"
            className="w-8 h-8 mb-1 opacity-80"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <circle cx="24" cy="24" r="14" />
            <circle cx="19" cy="21" r="1.5" fill="currentColor" />
            <circle cx="29" cy="21" r="1.5" fill="currentColor" />
            <path d="M19 28c1.5 1.8 8.5 1.8 10 0" strokeLinecap="round" />
          </svg>
          <span className="text-xs font-bold leading-tight">
            {silhouette ? '???' : plushie.name}
          </span>
        </div>
      )}
    </div>
  );
};
