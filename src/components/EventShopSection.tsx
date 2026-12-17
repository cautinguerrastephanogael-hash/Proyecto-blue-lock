import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gem,
  Hand,
  ShoppingBag,
  Sparkles,
  Swords,
  Target,
} from 'lucide-react';
import { BAROU_SANRIO_EVENT_COST, EVENT_SHOP_PLUSHIES } from '../data/plushies';
import { PlushieId, SavedProgress } from '../types/game';
import { PlushieImage } from './PlushieImage';

interface EventShopSectionProps {
  progress: SavedProgress;
  onBuyEventPlushie: (plushieId: PlushieId, cost: number) => boolean;
  onGoToTraining: () => void;
  onGoToFreeKick: (id: PlushieId) => void;
  onGoToMatches: () => void;
}

export const EventShopSection: React.FC<EventShopSectionProps> = ({
  progress,
  onBuyEventPlushie,
  onGoToTraining,
  onGoToFreeKick,
  onGoToMatches,
}) => {
  const [purchasedBanner, setPurchasedBanner] = useState<string | null>(null);

  const handlePurchase = (plushieId: PlushieId, fullName: string, cost: number) => {
    const ok = onBuyEventPlushie(plushieId, cost);
    if (ok) {
      setPurchasedBanner(`¡Canjeaste a ${fullName} por ${cost} Fichajes Supremos!`);
    }
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-6 h-6 text-fuchsia-300" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Tienda de Personajes de Evento
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Canjea personajes exclusivos de evento usando tus Fichajes Supremos (puntos de fichajes
            conseguidos al entrenar personajes Épico+ o ganar Partidos).
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm shrink-0">
          <div className="flex items-center gap-2">
            <Gem className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
            <span className="text-slate-400">Tus Fichajes Supremos:</span>
            <strong className="font-mono text-lg font-extrabold tabular-nums text-fuchsia-300">
              {progress.supremeFichajes} FS
            </strong>
          </div>
        </div>
      </div>

      {purchasedBanner && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 animate-modal-pop">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{purchasedBanner}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onGoToFreeKick('barou_sanrio')}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
            >
              Probar en Tiro Libre
            </button>
            <button
              type="button"
              onClick={onGoToMatches}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
            >
              Usar en Partidos
            </button>
          </div>
        </div>
      )}

      {/* Featured Event Characters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {EVENT_SHOP_PLUSHIES.map((plushie) => {
          const cost = plushie.eventShopCost ?? BAROU_SANRIO_EVENT_COST;
          const ownedCount = progress.collection[plushie.id]?.count ?? 0;
          const isOwned = (progress.collection[plushie.id]?.totalObtained ?? 0) > 0;
          const canAfford = progress.supremeFichajes >= cost;
          const missingAmount = Math.max(0, cost - progress.supremeFichajes);
          const progressPct = Math.min(100, Math.round((progress.supremeFichajes / cost) * 100));

          return (
            <article
              key={plushie.id}
              className="lg:col-span-8 rounded-2xl bg-[#131E36] border border-purple-400/45 p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="shrink-0 mx-auto sm:mx-0">
                  <PlushieImage
                    plushie={plushie}
                    sizeClass="w-44 h-44 sm:w-48 sm:h-48"
                    roundedClass="rounded-2xl"
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <Gem className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
                    <span className="text-fuchsia-300">{plushie.rarityLabel}</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      N.º {plushie.dexNumber}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-rose-300">{plushie.teamLabel}</span>
                    {isOwned && (
                      <>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-emerald-400 font-mono tabular-nums">
                          En tu Egodex (x{ownedCount})
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-3xl font-extrabold text-white tracking-tight">
                    {plushie.fullName}
                  </h3>

                  <p className="mt-1 text-xs font-semibold text-amber-300">
                    {plushie.kickStyleLabel}
                  </p>

                  <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                    {plushie.description}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-xs">
                    <div>
                      <p className="text-slate-400">Entrenar/clic</p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-400">
                        +{plushie.clickReward} F · +{plushie.supremeClickReward} FS
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Venta duplicado</p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-amber-300">
                        {plushie.sellValue} F
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Precio Evento</p>
                      <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-fuchsia-300">
                        {cost} FS
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress + Buy Action */}
              <div className="border-t border-white/10 pt-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-semibold">
                      Progreso de Fichajes Supremos
                    </span>
                    <span className="font-mono font-bold tabular-nums text-fuchsia-300">
                      {Math.min(progress.supremeFichajes, cost)} / {cost} FS ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-purple-500 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handlePurchase(plushie.id, plushie.fullName, cost)}
                    className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-display text-sm font-extrabold transition-all whitespace-nowrap ${
                      canAfford
                        ? 'bg-purple-600 hover:bg-purple-500 active:scale-[0.99] text-white shadow-[0_10px_28px_rgba(168,85,247,0.35)] cursor-pointer'
                        : 'bg-slate-800 text-slate-400 border border-white/10 cursor-not-allowed'
                    }`}
                  >
                    <Gem className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {canAfford
                        ? isOwned
                          ? `Canjear copia extra (${cost} FS)`
                          : `Canjear a ${plushie.name} (${cost} FS)`
                        : `Te faltan ${missingAmount} Fichajes Supremos`}
                    </span>
                  </button>

                  {isOwned && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onGoToFreeKick(plushie.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/35 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Target className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tiro Libre</span>
                      </button>
                      <button
                        type="button"
                        onClick={onGoToMatches}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/35 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Partidos</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        {/* Right Info Card: How to earn Fichajes Supremos */}
        <aside className="lg:col-span-4 rounded-2xl bg-[#131E36] border border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-white">
                Cómo reunir 1000 Fichajes Supremos
              </h3>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="rounded-xl bg-[#0F182C] border border-white/10 p-3.5">
                <p className="font-bold text-fuchsia-300 flex items-center gap-1.5">
                  <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>1. Entrena personajes Épico, Legendario o Mítico</span>
                </p>
                <p className="mt-1 text-slate-400">
                  Cada clic sobre Nagi, Reo Team V, Barou Team X, Rin, Yukimiya, Reo Sub20 o Rin
                  Sub20 suma +4 Fichajes Supremos al instante.
                </p>
              </div>

              <div className="rounded-xl bg-[#0F182C] border border-white/10 p-3.5">
                <p className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>2. Gana Partidos 3v3 por Turnos</span>
                </p>
                <p className="mt-1 text-slate-400">
                  Lleva al menos un personaje Épico o superior en tu equipo titular para obtener +8
                  Fichajes Supremos por victoria (+4 por empate).
                </p>
              </div>

              <div className="rounded-xl bg-[#0F182C] border border-white/10 p-3.5">
                <p className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Exclusivo de Evento</span>
                </p>
                <p className="mt-1 text-slate-400">
                  Barou Sanrio tiene rareza Mítica y no aparece en la Ruleta Clásica ni en la Ruleta
                  Supremos: solo se desbloquea aquí por 1000 FS.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onGoToTraining}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Hand className="w-4 h-4" aria-hidden="true" />
              <span>Ir a Entrenar (+4 FS/clic)</span>
            </button>
            <button
              type="button"
              onClick={onGoToMatches}
              className="w-full py-3 px-4 rounded-xl bg-[#0F182C] hover:bg-[#172440] text-slate-200 border border-white/10 font-display text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Swords className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Jugar Partidos por Turnos</span>
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
};
