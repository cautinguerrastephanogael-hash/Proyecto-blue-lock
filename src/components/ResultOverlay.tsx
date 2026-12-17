import React from 'react';
import { CircleDot, Coins, Crown, Flame, Gem, Layers, Sparkles, Trophy, X } from 'lucide-react';
import { PlushieDef, Rarity } from '../types/game';
import { PlushieImage } from './PlushieImage';

interface ResultOverlayProps {
  plushie: PlushieDef;
  wasNew: boolean;
  ownedCount: number;
  reactionTriggered?: string | null;
  effectiveProbability: number;
  onClose: () => void;
  onSellDuplicate: () => void;
}

export const ResultOverlay: React.FC<ResultOverlayProps> = ({
  plushie,
  wasNew,
  ownedCount,
  reactionTriggered,
  effectiveProbability,
  onClose,
  onSellDuplicate,
}) => {
  const isMythic = plushie.rarity === Rarity.MITICO;
  const isLegendary = plushie.rarity === Rarity.LEGENDARIO;
  const isEpic = plushie.rarity === Rarity.EPICO;
  const isCommon = plushie.rarity === Rarity.COMUN;
  const canSell = ownedCount > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
    >
      <div
        className={`relative w-full max-w-md rounded-2xl bg-[#131E36] p-6 sm:p-8 border animate-modal-pop ${
          isMythic
            ? 'border-purple-400/70 shadow-[0_24px_64px_rgba(168,85,247,0.35)]'
            : isLegendary
              ? 'border-rose-500/60 shadow-[0_24px_64px_rgba(244,63,94,0.28)]'
              : isEpic
                ? 'border-amber-400/50 shadow-[0_24px_64px_rgba(245,158,11,0.22)]'
                : isCommon
                  ? 'border-blue-400/35 shadow-[0_24px_64px_rgba(0,0,0,0.65)]'
                  : 'border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.65)]'
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Cerrar ventana de premio"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          {/* Status line */}
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-300 mb-4">
            {isMythic ? (
              <Gem className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
            ) : isLegendary ? (
              <Trophy className="w-4 h-4 text-rose-400" aria-hidden="true" />
            ) : isEpic ? (
              <Crown className="w-4 h-4 text-amber-400" aria-hidden="true" />
            ) : isCommon ? (
              <CircleDot className="w-4 h-4 text-blue-400" aria-hidden="true" />
            ) : (
              <Layers className="w-4 h-4 text-slate-300" aria-hidden="true" />
            )}
            <span
              className={
                isMythic
                  ? 'text-fuchsia-300'
                  : isLegendary
                    ? 'text-rose-400'
                    : isEpic
                      ? 'text-amber-300'
                      : isCommon
                        ? 'text-blue-300'
                        : 'text-slate-300'
              }
            >
              {plushie.rarityLabel}
            </span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-300">
              N.º {plushie.dexNumber}
            </span>
            <span className="text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-300">
              {effectiveProbability}% prob.
            </span>
          </div>

          {/* Plushie Showcase */}
          <div className="my-2 animate-plushie-float">
            <PlushieImage
              plushie={plushie}
              sizeClass="w-40 h-40 sm:w-44 sm:h-44"
              roundedClass="rounded-2xl"
            />
          </div>

          <p
            className={`mt-4 text-xs font-bold tracking-wide ${
              wasNew ? 'text-emerald-400' : 'text-slate-300'
            }`}
          >
            {wasNew
              ? '¡Nuevo personaje registrado en tu Egodex!'
              : `Copia añadida · Ahora tienes ${ownedCount} en total`}
          </p>

          <h2
            id="result-modal-title"
            className="mt-1.5 font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight"
          >
            {plushie.fullName}
          </h2>

          <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-sm">
            {plushie.description}
          </p>

          {/* Chemical Reaction Trigger Alert */}
          {reactionTriggered && (
            <div className="mt-4 w-full rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 text-left flex items-start gap-2.5">
              <Flame className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-amber-200">{reactionTriggered} activada</p>
                <p className="text-amber-100/80">
                  Suerte aumentada durante 1 minuto en la ruleta (Épico 32%, Legendario 16%,
                  Mítico 8%).
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 w-full flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 py-3 px-5 rounded-xl font-display font-bold text-sm transition-colors whitespace-nowrap cursor-pointer ${
                isMythic
                  ? 'bg-purple-500 hover:bg-purple-400 text-white'
                  : isLegendary
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : isEpic
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              Guardar y continuar
            </button>

            {canSell && (
              <button
                type="button"
                onClick={onSellDuplicate}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm bg-slate-800 hover:bg-slate-700 text-slate-100 border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span className="tabular-nums">Vender (+{plushie.sellValue} F)</span>
              </button>
            )}
          </div>

          {(isEpic || isLegendary || isMythic) && (
            <div
              className={`mt-4 flex items-center gap-1.5 text-xs ${
                isMythic
                  ? 'text-fuchsia-300/95'
                  : isLegendary
                    ? 'text-rose-300/90'
                    : 'text-amber-300/90'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isMythic
                  ? `¡Premio mítico exclusivo! (${effectiveProbability}% en este giro).`
                  : isLegendary
                    ? `¡Premio legendario! (${effectiveProbability}% en este giro).`
                    : `¡Tirada épica! (${effectiveProbability}% en este giro).`}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
