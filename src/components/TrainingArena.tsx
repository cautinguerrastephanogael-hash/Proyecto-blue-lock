import React, { useState } from 'react';
import {
  CircleDot,
  Coins,
  Crown,
  Gem,
  Hand,
  Layers,
  Lock,
  Trophy,
} from 'lucide-react';
import { PLUSHIES, PLUSHIE_LIST } from '../data/plushies';
import { PlushieId, Rarity, SavedProgress } from '../types/game';
import { PlushieImage } from './PlushieImage';

interface TrainingArenaProps {
  progress: SavedProgress;
  activeTraineeId: PlushieId | null;
  onSelectTrainee: (id: PlushieId) => void;
  onCharacterClick: (id: PlushieId) => void;
  onGoToRoulette: () => void;
}

interface FloatingCoin {
  id: number;
  amount: number;
  supremeAmount: number;
  x: number;
  y: number;
}

export const TrainingArena: React.FC<TrainingArenaProps> = ({
  progress,
  activeTraineeId,
  onSelectTrainee,
  onCharacterClick,
  onGoToRoulette,
}) => {
  const [floatingCoins, setFloatingCoins] = useState<FloatingCoin[]>([]);
  const [sessionCoinsEarned, setSessionCoinsEarned] = useState<number>(0);
  const [sessionSupremeEarned, setSessionSupremeEarned] = useState<number>(0);

  const unlockedList = PLUSHIE_LIST.filter(
    (p) => (progress.collection[p.id]?.totalObtained ?? 0) > 0
  );

  const resolvedTraineeId =
    activeTraineeId && (progress.collection[activeTraineeId]?.totalObtained ?? 0) > 0
      ? activeTraineeId
      : unlockedList[0]?.id ?? null;

  const activePlushie = resolvedTraineeId ? PLUSHIES[resolvedTraineeId] : null;

  const handlePadClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!activePlushie) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;

    onCharacterClick(activePlushie.id);
    setSessionCoinsEarned((prev) => prev + activePlushie.clickReward);
    if (activePlushie.supremeClickReward > 0) {
      setSessionSupremeEarned((prev) => prev + activePlushie.supremeClickReward);
    }

    const id = Date.now() + Math.random();
    setFloatingCoins((prev) => [
      ...prev.slice(-6),
      {
        id,
        amount: activePlushie.clickReward,
        supremeAmount: activePlushie.supremeClickReward,
        x,
        y,
      },
    ]);
    window.setTimeout(() => {
      setFloatingCoins((prev) => prev.filter((item) => item.id !== id));
    }, 550);
  };

  const renderRarityIcon = (rarity: Rarity) => {
    if (rarity === Rarity.MITICO) {
      return <Gem className="w-4 h-4 text-fuchsia-300 shrink-0" aria-hidden="true" />;
    }
    if (rarity === Rarity.LEGENDARIO) {
      return <Trophy className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />;
    }
    if (rarity === Rarity.EPICO) {
      return <Crown className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />;
    }
    if (rarity === Rarity.COMUN) {
      return <CircleDot className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />;
    }
    return <Layers className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />;
  };

  const getRarityTextClass = (rarity: Rarity) => {
    if (rarity === Rarity.MITICO) return 'text-fuchsia-300';
    if (rarity === Rarity.LEGENDARIO) return 'text-rose-400';
    if (rarity === Rarity.EPICO) return 'text-amber-300';
    if (rarity === Rarity.COMUN) return 'text-blue-300';
    return 'text-slate-300';
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Campo de Entrenamiento
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Haz clic en tu personaje conseguido: Básico +5 F · Común +10 F · Épico +20 F ·
            Legendario +25 F · Mítico +35 F. Solo de Épico en adelante otorgan +4 Fichajes Supremos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300 shrink-0">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span className="font-mono font-bold tabular-nums text-amber-300">
              +{sessionCoinsEarned} F
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Gem className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
            <span className="font-mono font-bold tabular-nums text-fuchsia-300">
              +{sessionSupremeEarned} FS
            </span>
          </div>
        </div>
      </div>

      {/* Main Split: Click Pad + Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Interactive Character Click Stage */}
        <div className="lg:col-span-7 rounded-2xl bg-[#131E36] border border-white/10 p-6 sm:p-8 flex flex-col items-center text-center">
          {activePlushie ? (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold mb-4">
                {renderRarityIcon(activePlushie.rarity)}
                <span className={getRarityTextClass(activePlushie.rarity)}>
                  {activePlushie.rarityLabel}
                </span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-amber-300 font-bold">
                  +{activePlushie.clickReward} F/clic
                </span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`font-mono tabular-nums font-bold ${
                    activePlushie.supremeClickReward > 0 ? 'text-fuchsia-300' : 'text-slate-500'
                  }`}
                >
                  {activePlushie.supremeClickReward > 0
                    ? `+${activePlushie.supremeClickReward} Fichajes Supremos`
                    : '0 Fichajes Supremos'}
                </span>
              </div>

              <button
                type="button"
                onClick={handlePadClick}
                className="relative group w-full max-w-sm rounded-2xl bg-[#0F182C] hover:bg-[#172440] active:scale-[0.97] border border-white/15 p-8 flex flex-col items-center justify-center transition-all duration-100 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400/50 overflow-hidden"
                aria-label={`Entrenar con ${activePlushie.fullName} para ganar ${activePlushie.clickReward} fichas`}
              >
                <div className="transition-transform duration-100 group-hover:scale-105 group-active:scale-95">
                  <PlushieImage
                    plushie={activePlushie}
                    sizeClass="w-44 h-44 sm:w-48 sm:h-48"
                    roundedClass="rounded-2xl"
                  />
                </div>

                <h3 className="mt-5 font-display text-2xl font-extrabold text-white tracking-tight">
                  {activePlushie.fullName}
                </h3>

                <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 text-sm font-semibold text-amber-300">
                  <Hand className="w-4 h-4" aria-hidden="true" />
                  <span className="tabular-nums">
                    +{activePlushie.clickReward} fichas
                    {activePlushie.supremeClickReward > 0 && (
                      <span className="text-fuchsia-300">
                        {' '}
                        · +{activePlushie.supremeClickReward} supremos
                      </span>
                    )}
                  </span>
                </div>

                {/* Floating +Coins indicators */}
                {floatingCoins.map((fc) => (
                  <span
                    key={fc.id}
                    className="pointer-events-none absolute font-mono text-base font-extrabold text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] animate-modal-pop"
                    style={{
                      left: `${Math.min(Math.max(fc.x, 32), 260)}px`,
                      top: `${Math.max(fc.y - 24, 16)}px`,
                    }}
                  >
                    +{fc.amount} F
                    {fc.supremeAmount > 0 && (
                      <span className="ml-1.5 text-fuchsia-300">+{fc.supremeAmount} FS</span>
                    )}
                  </span>
                ))}
              </button>

              <p className="mt-4 text-xs text-slate-400">
                Los personajes Básicos y Comunes no dan Fichajes Supremos; solo de Épico en adelante
                suman +4 por clic.
              </p>
            </>
          ) : (
            <div className="py-12 px-4 flex flex-col items-center">
              <p className="font-display text-lg font-bold text-white">
                Todavía no tienes personajes para entrenar
              </p>
              <p className="mt-2 text-sm text-slate-400 max-w-sm">
                Gira la ruleta para conseguir tu primer peluche y desbloquear el entrenamiento por
                clics.
              </p>
              <button
                type="button"
                onClick={onGoToRoulette}
                className="mt-6 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-sm font-bold transition-colors cursor-pointer"
              >
                Ir a la ruleta
              </button>
            </div>
          )}
        </div>

        {/* Right: Select Character to Click */}
        <aside className="lg:col-span-5 rounded-2xl bg-[#131E36] border border-white/10 p-6">
          <h3 className="font-display text-lg font-bold text-white mb-1">
            Selecciona tu personaje
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Elige cualquiera de tus peluches desbloqueados para generar fichas.
          </p>

          <ul className="space-y-2.5" aria-label="Personajes disponibles para entrenar">
            {PLUSHIE_LIST.map((plushie) => {
              const isUnlocked = (progress.collection[plushie.id]?.totalObtained ?? 0) > 0;
              const isSelected = activePlushie?.id === plushie.id;

              return (
                <li key={plushie.id}>
                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => onSelectTrainee(plushie.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center gap-3.5 ${
                      !isUnlocked
                        ? 'bg-[#0C1425] border-white/5 opacity-65 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#1B2B4B] border-amber-400/50 cursor-pointer'
                          : 'bg-[#0F182C] hover:bg-[#172440] border-white/10 cursor-pointer'
                    }`}
                  >
                    <PlushieImage
                      plushie={plushie}
                      sizeClass="w-12 h-12 shrink-0"
                      roundedClass="rounded-xl"
                      silhouette={!isUnlocked}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm text-white truncate">
                          {isUnlocked ? plushie.fullName : '??? (Bloqueado)'}
                        </span>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                            isUnlocked ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          +{plushie.clickReward} F
                          {plushie.supremeClickReward > 0 && (
                            <span className={isUnlocked ? 'text-fuchsia-300' : 'text-slate-500'}>
                              {' '}
                              · +{plushie.supremeClickReward} FS
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          {renderRarityIcon(plushie.rarity)}
                          <span className={getRarityTextClass(plushie.rarity)}>
                            {plushie.rarityLabel}
                          </span>
                        </div>

                        {!isUnlocked ? (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Ruleta</span>
                          </span>
                        ) : isSelected ? (
                          <span className="text-emerald-400 font-semibold">Seleccionado</span>
                        ) : (
                          <span className="text-slate-400">Usar</span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </section>
  );
};
