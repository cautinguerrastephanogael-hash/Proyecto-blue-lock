import React from 'react';
import {
  CircleDot,
  Crown,
  Flame,
  Gem,
  HelpCircle,
  Layers,
  Percent,
  Target,
  Trophy,
} from 'lucide-react';
import { PLUSHIE_LIST, SPIN_COST, SUPREME_SPIN_COST } from '../data/plushies';
import { Rarity, SavedProgress } from '../types/game';
import { PlushieImage } from './PlushieImage';

interface OddsAndRulesViewProps {
  progress: SavedProgress;
  isLuckBoostActive: boolean;
}

export const OddsAndRulesView: React.FC<OddsAndRulesViewProps> = ({
  progress,
  isLuckBoostActive,
}) => {
  const totalSpins = progress.totalSpins;

  return (
    <section className="space-y-10">
      {/* Section 1: Probabilities Table */}
      <div className="space-y-6">
        <div className="border-b border-white/10 pb-5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Probabilidades y Habilidades de Tiro
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Ruleta Clásica (25 casillas) y Ruleta Fichajes Supremos (20 casillas, solo Épico a Mítico).
          </p>
        </div>

        <div className="rounded-2xl bg-[#131E36] border border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs font-semibold text-slate-400">
                  <th className="py-3.5 px-5">N.º</th>
                  <th className="py-3.5 px-5">Peluche</th>
                  <th className="py-3.5 px-5">Rareza</th>
                  <th className="py-3.5 px-5">Clásica</th>
                  <th className="py-3.5 px-5">Supremos</th>
                  <th className="py-3.5 px-5">Fichas / Sup. clic</th>
                  <th className="py-3.5 px-5">Estilo de Tiro Libre</th>
                  <th className="py-3.5 px-5">% Real</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {PLUSHIE_LIST.map((plushie) => {
                  const isMythic = plushie.rarity === Rarity.MITICO;
                  const isLegendary = plushie.rarity === Rarity.LEGENDARIO;
                  const isEpic = plushie.rarity === Rarity.EPICO;
                  const isCommon = plushie.rarity === Rarity.COMUN;
                  const obtained = progress.collection[plushie.id]?.totalObtained ?? 0;
                  const realRate =
                    totalSpins > 0 ? ((obtained / totalSpins) * 100).toFixed(1) : '0.0';

                  return (
                    <tr key={plushie.id} className="hover:bg-white/[0.02]">
                      <td className="py-4 px-5 font-mono text-xs font-bold tabular-nums text-slate-400">
                        #{plushie.dexNumber}
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <PlushieImage
                            plushie={plushie}
                            sizeClass="w-11 h-11"
                            roundedClass="rounded-lg"
                          />
                          <div>
                            <p className="font-semibold text-white">{plushie.fullName}</p>
                            <p className="text-xs text-slate-400">
                              {plushie.teamLabel} · {plushie.jerseyNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            isMythic
                              ? 'text-fuchsia-300'
                              : isLegendary
                                ? 'text-rose-400'
                                : isEpic
                                  ? 'text-amber-300'
                                  : isCommon
                                    ? 'text-blue-300'
                                    : 'text-slate-300'
                          }`}
                        >
                          {isMythic ? (
                            <Gem className="w-4 h-4" aria-hidden="true" />
                          ) : isLegendary ? (
                            <Trophy className="w-4 h-4" aria-hidden="true" />
                          ) : isEpic ? (
                            <Crown className="w-4 h-4" aria-hidden="true" />
                          ) : isCommon ? (
                            <CircleDot className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Layers className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>{plushie.rarityLabel}</span>
                        </span>
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums font-bold text-white">
                        {plushie.eventShopCost
                          ? 'Evento'
                          : `${
                              isLuckBoostActive ? plushie.boostedProbability : plushie.probability
                            }%`}
                      </td>
                      <td
                        className={`py-4 px-5 font-mono tabular-nums font-bold ${
                          plushie.eventShopCost || plushie.supremeProbability
                            ? 'text-fuchsia-300'
                            : 'text-slate-600'
                        }`}
                      >
                        {plushie.eventShopCost
                          ? `${plushie.eventShopCost} FS`
                          : plushie.supremeProbability
                            ? `${
                                isLuckBoostActive
                                  ? plushie.supremeBoostedProbability ?? plushie.supremeProbability
                                  : plushie.supremeProbability
                              }%`
                            : '—'}
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums font-semibold">
                        <span className="text-emerald-400">+{plushie.clickReward} F</span>
                        {plushie.supremeClickReward > 0 && (
                          <span className="ml-1.5 text-fuchsia-300">
                            · +{plushie.supremeClickReward} FS
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-200">
                        {plushie.kickStyleLabel}
                      </td>
                      <td className="py-4 px-5 font-mono tabular-nums text-slate-300">
                        {totalSpins > 0 ? `${realRate}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Section 2: Rules Cards */}
      <div className="space-y-5">
        <h3 className="font-display text-xl font-bold text-white">Reglas del Juego</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10">
            <p className="font-mono text-xs text-fuchsia-300 font-bold mb-2">
              01. Dos Ruletas
            </p>
            <h4 className="font-display text-base font-bold text-white mb-2">
              Clásica ({SPIN_COST} F) · Supremos ({SUPREME_SPIN_COST} FS)
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              En «Fichajes Supremos» solo aparecen de Épico a Mítico (Nagi, Reo Team V, Barou, Rin
              3ra, Yukimiya, Reo y Rin Sub20).
            </p>
          </div>

          <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10">
            <p className="font-mono text-xs text-emerald-300 font-bold mb-2">
              02. Tiro Libre
            </p>
            <h4 className="font-display text-base font-bold text-white mb-2">
              Vence a Gagamaru
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Reo Team V copia técnicas de Básico a Épico de forma imperfecta (~85%); Reo Sub20
              copia todas. Cada peluche conserva su estilo único.
            </p>
          </div>

          <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10">
            <p className="font-mono text-xs text-sky-300 font-bold mb-2">
              03. Partidos por Turnos
            </p>
            <h4 className="font-display text-base font-bold text-white mb-2">
              Táctica 5v5 paso a paso
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              En cancha grande 12×7 eliges dónde mover a tu jugador, ejecutas Pasar, Driblear,
              Disparar o todas las habilidades de Tiro Libre con enfriamiento por turnos.
            </p>
          </div>

          <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10">
            <p className="font-mono text-xs text-amber-300 font-bold mb-2">
              04. Reacción química
            </p>
            <h4 className="font-display text-base font-bold text-white mb-2">
              Suerte extra 1 minuto
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Reúne 2+ del Team Z o al dúo Team V (Nagi + Reo Team V) para activar suerte aumentada
              durante 60 s.
            </p>
          </div>

          <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10">
            <p className="font-mono text-xs text-rose-300 font-bold mb-2">05. Tienda Evento</p>
            <h4 className="font-display text-base font-bold text-white mb-2">
              Barou Sanrio (1000 FS)
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Entrena con Épico+ (+4 FS/clic) o gana partidos para juntar 1000 Fichajes Supremos y
              canjear al mítico Barou Sanrio.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10 flex items-start gap-3">
            <Percent className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-slate-300 leading-relaxed">
              Clásica base: 36% Básicos, 12% Común, 32% Épicos, 8% Legendario y 12% Mítico. Supremos
              base: 50% Épicos, 20% Legendario y 30% Mítico.
            </p>
          </div>

          <div className="rounded-2xl bg-[#131E36] p-5 border border-amber-400/30 flex items-start gap-3">
            <Flame className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-slate-300 leading-relaxed">
              Con Reacción Química (1 min): Clásica (24% Básicos, 8% Común, 32% Épicos, 12% Leg.,
              24% Mítico) y Supremos (40% Épico, 25% Leg., 35% Mítico).
            </p>
          </div>

          <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10 flex items-start gap-3">
            <Target className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-slate-300 leading-relaxed">
              Cada gol en Tiro Libre otorga +25 fichas (+15 extra al ángulo) y cada victoria en
              Partidos 5v5 otorga +85 fichas.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10 flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-slate-300 leading-relaxed">
            Puedes vender copias repetidas desde la Egodex o la Lista Egodex para conseguir fichas
            adicionales.
          </p>
        </div>
      </div>
    </section>
  );
};
