import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  CircleDot,
  Coins,
  Crown,
  Flame,
  Gem,
  Hand,
  Layers,
  Lock,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import { PLUSHIES, PLUSHIE_LIST } from '../data/plushies';
import { CollectionEntry, PlushieId, Rarity, SavedProgress } from '../types/game';
import { PlushieImage } from './PlushieImage';

interface CollectionSectionProps {
  progress: SavedProgress;
  initialSelectedId?: PlushieId;
  onSetFeatured: (plushieId: PlushieId) => void;
  onSellOne: (plushieId: PlushieId) => void;
  onTrainWithCharacter: (plushieId: PlushieId) => void;
  onFreeKickWithCharacter: (plushieId: PlushieId) => void;
}

type EgodexFilter = 'todos' | 'capturados' | 'faltantes';

export const CollectionSection: React.FC<CollectionSectionProps> = ({
  progress,
  initialSelectedId,
  onSetFeatured,
  onSellOne,
  onTrainWithCharacter,
  onFreeKickWithCharacter,
}) => {
  const [filter, setFilter] = useState<EgodexFilter>('todos');
  const [selectedId, setSelectedId] = useState<PlushieId>(initialSelectedId ?? 'isagi_team_z');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);

  const unlockedCount = PLUSHIE_LIST.filter(
    (p) => (progress.collection[p.id]?.totalObtained ?? 0) > 0
  ).length;
  const totalPlushiesHeld = PLUSHIE_LIST.reduce(
    (acc, p) => acc + (progress.collection[p.id]?.count ?? 0),
    0
  );
  const completionPct = Math.round((unlockedCount / PLUSHIE_LIST.length) * 100);

  const filteredList = PLUSHIE_LIST.filter((p) => {
    const isCaptured = (progress.collection[p.id]?.totalObtained ?? 0) > 0;
    if (filter === 'capturados') return isCaptured;
    if (filter === 'faltantes') return !isCaptured;
    return true;
  });

  const selectedPlushie = PLUSHIES[selectedId];
  const selectedEntry: CollectionEntry | null = progress.collection[selectedId];
  const isSelectedCaptured = (selectedEntry?.totalObtained ?? 0) > 0;
  const selectedCount = selectedEntry?.count ?? 0;
  const isSelectedFeatured = progress.featuredPlushieId === selectedId;

  const teamZIds: PlushieId[] = ['isagi_team_z', 'kunigami_team_z', 'bachira_team_z'];
  const teamZCount = teamZIds.filter(
    (id) => (progress.collection[id]?.totalObtained ?? 0) > 0
  ).length;
  const isagiWhiteTotal = progress.collection.isagi?.totalObtained ?? 0;
  const nagiTotal = progress.collection.nagi?.totalObtained ?? 0;
  const reoTeamVTotal = progress.collection.reo_team_v?.totalObtained ?? 0;
  const barouTotal = progress.collection.barou_team_x?.totalObtained ?? 0;
  const rinTotal = progress.collection.itoshi_rin?.totalObtained ?? 0;
  const yukimiyaTotal = progress.collection.yukimiya_sub20?.totalObtained ?? 0;
  const reoTotal = progress.collection.reo_sub20?.totalObtained ?? 0;
  const rinSub20Total = progress.collection.rin_sub20?.totalObtained ?? 0;
  const barouSanrioTotal = progress.collection.barou_sanrio?.totalObtained ?? 0;

  const milestones = [
    {
      id: 'first-pull',
      title: 'Primer fichaje',
      detail: 'Consigue tu primer peluche en la ruleta',
      done: progress.totalSpins >= 1 && totalPlushiesHeld >= 1,
      progressText: `${Math.min(progress.totalSpins, 1)}/1`,
    },
    {
      id: 'team-z-reaction',
      title: 'Reacción Química: Team Z',
      detail: 'Consigue al menos 2 personajes del Team Z para activar suerte',
      done: teamZCount >= 2,
      progressText: `${Math.min(teamZCount, 2)}/2`,
    },
    {
      id: 'full-egodex',
      title: 'Egodex completa',
      detail: `Registra los ${PLUSHIE_LIST.length} peluches en tu Egodex`,
      done: unlockedCount === PLUSHIE_LIST.length,
      progressText: `${unlockedCount}/${PLUSHIE_LIST.length}`,
    },
    {
      id: 'free-kick-ace',
      title: 'Goleador de Tiro Libre',
      detail: 'Anota 5 goles contra Gagamaru Peluche',
      done: progress.freeKickGoals >= 5,
      progressText: `${Math.min(progress.freeKickGoals, 5)}/5`,
    },
    {
      id: 'match-winner',
      title: 'Campeón de Partidos',
      detail: 'Gana 3 partidos 3v3 con tus personajes',
      done: progress.matchWins >= 3,
      progressText: `${Math.min(progress.matchWins, 3)}/3`,
    },
    {
      id: 'isagi-white-fan',
      title: 'Coleccionista constante',
      detail: 'Obtén 4 peluches de Isagi Team White en total',
      done: isagiWhiteTotal >= 4,
      progressText: `${Math.min(isagiWhiteTotal, 4)}/4`,
    },
    {
      id: 'nagi-master',
      title: 'Cazador de épicos',
      detail: 'Obtén 3 peluches de Nagi Team V',
      done: nagiTotal >= 3,
      progressText: `${Math.min(nagiTotal, 3)}/3`,
    },
    {
      id: 'mi-tesoro-duo',
      title: 'Química: Mi Tesoro',
      detail: 'Reúne a Reo Team V y Nagi Team V para su combo en Partidos',
      done: reoTeamVTotal >= 1 && nagiTotal >= 1,
      progressText: `${(reoTeamVTotal >= 1 ? 1 : 0) + (nagiTotal >= 1 ? 1 : 0)}/2`,
    },
    {
      id: 'barou-king',
      title: 'El Rey del Team X',
      detail: 'Captura a Barou Team X en la ruleta',
      done: barouTotal >= 1,
      progressText: `${Math.min(barouTotal, 1)}/1`,
    },
    {
      id: 'rin-legend',
      title: 'Egoísta Legendario',
      detail: 'Captura a Itoshi Rin 3ra Selección',
      done: rinTotal >= 1,
      progressText: `${Math.min(rinTotal, 1)}/1`,
    },
    {
      id: 'yukimiya-mythic',
      title: 'Joya Mítica Sub-20',
      detail: 'Consigue a Yukimiya Sub20 en la ruleta',
      done: yukimiyaTotal >= 1,
      progressText: `${Math.min(yukimiyaTotal, 1)}/1`,
    },
    {
      id: 'reo-mythic',
      title: 'Camaleón Sub-20',
      detail: 'Consigue a Reo Sub20 en la ruleta',
      done: reoTotal >= 1,
      progressText: `${Math.min(reoTotal, 1)}/1`,
    },
    {
      id: 'rin-sub20-mythic',
      title: 'Destructor Sub-20',
      detail: 'Consigue a Rin Sub20 en la ruleta',
      done: rinSub20Total >= 1,
      progressText: `${Math.min(rinSub20Total, 1)}/1`,
    },
    {
      id: 'barou-sanrio-event',
      title: 'Rey Sanrio de Evento',
      detail: 'Canjea a Barou Sanrio por 1000 Fichajes Supremos en Tienda Evento',
      done: barouSanrioTotal >= 1,
      progressText: `${Math.min(barouSanrioTotal, 1)}/1`,
    },
  ];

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
      {/* Egodex Header + Completion Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 border-b border-white/10 pb-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Egodex de Peluches
            </h2>
          </div>
          <p className="text-sm text-slate-400">
            <span className="font-mono tabular-nums text-white font-semibold">
              {unlockedCount}/{PLUSHIE_LIST.length}
            </span>{' '}
            personajes registrados ({completionPct}%) ·{' '}
            <span className="font-mono tabular-nums text-slate-200 font-semibold">
              {totalPlushiesHeld}
            </span>{' '}
            peluches en tu inventario
          </p>
          <div className="w-full max-w-xs h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        {/* Interactive Egodex Filter Tabs */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#131E36] border border-white/10 self-start md:self-auto"
          role="tablist"
          aria-label="Filtrar lista de personajes"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'todos'}
            onClick={() => setFilter('todos')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'todos' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Todos ({PLUSHIE_LIST.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'capturados'}
            onClick={() => setFilter('capturados')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'capturados'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Capturados ({unlockedCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'faltantes'}
            onClick={() => setFilter('faltantes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === 'faltantes'
                ? 'bg-slate-700 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Faltantes ({PLUSHIE_LIST.length - unlockedCount})
          </button>
        </div>
      </div>

      {/* Egodex Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Character Registry List */}
        <div className="lg:col-span-5 rounded-2xl bg-[#131E36] border border-white/10 p-4 flex flex-col">
          <div className="px-2 pb-3 mb-2 border-b border-white/10 flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>Registro de personajes</span>
            <span className="font-mono tabular-nums">
              {unlockedCount}/{PLUSHIE_LIST.length}
            </span>
          </div>

          {filteredList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 px-4 text-center">
              <p className="text-sm font-semibold text-slate-300">
                {filter === 'capturados'
                  ? 'Aún no has capturado ningún personaje.'
                  : '¡Ya tienes todos los peluches registrados!'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {filter === 'capturados'
                  ? 'Gira la ruleta para registrar tu primer peluche.'
                  : 'Tu Egodex está al 100%.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-2" aria-label="Lista Egodex de peluches">
              {filteredList.map((plushie) => {
                const entry = progress.collection[plushie.id];
                const isCaptured = (entry?.totalObtained ?? 0) > 0;
                const count = entry?.count ?? 0;
                const isSelected = selectedId === plushie.id;

                return (
                  <li key={plushie.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(plushie.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center gap-3.5 cursor-pointer ${
                        isSelected
                          ? 'bg-[#1B2B4B] border-blue-400/50'
                          : 'bg-[#0F182C] hover:bg-[#172440] border-white/5'
                      }`}
                    >
                      <PlushieImage
                        plushie={plushie}
                        sizeClass="w-14 h-14 shrink-0"
                        roundedClass="rounded-xl"
                        silhouette={!isCaptured}
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold tabular-nums text-slate-400">
                            N.º {plushie.dexNumber}
                          </span>
                          <span
                            className={`font-mono text-xs font-bold tabular-nums ${
                              isCaptured ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                          >
                            {isCaptured ? `x${count} en vitrina` : 'No obtenido'}
                          </span>
                        </div>

                        <p className="mt-0.5 font-display font-bold text-base text-white truncate">
                          {isCaptured ? plushie.name : '??? (Sin registrar)'}
                        </p>

                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className={getRarityTextClass(plushie.rarity)}>
                            {plushie.rarityLabel}
                          </span>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-slate-400">
                            {plushie.eventShopCost
                              ? `${plushie.eventShopCost} FS`
                              : `${plushie.probability}%`}
                          </span>
                          <span className="text-slate-600" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono tabular-nums text-amber-300/90">
                            +{plushie.clickReward} F/clic
                          </span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Detailed Character Inspector */}
        <article className="lg:col-span-7 rounded-2xl bg-[#131E36] border border-white/10 p-6 sm:p-8 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="shrink-0 mx-auto sm:mx-0">
              <PlushieImage
                plushie={selectedPlushie}
                sizeClass="w-40 h-40 sm:w-44 sm:h-44"
                roundedClass="rounded-2xl"
                silhouette={!isSelectedCaptured}
              />
            </div>

            <div className="flex-1 min-w-0 w-full">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="font-mono tabular-nums text-slate-400">
                  N.º {selectedPlushie.dexNumber}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                {renderRarityIcon(selectedPlushie.rarity)}
                <span className={getRarityTextClass(selectedPlushie.rarity)}>
                  {selectedPlushie.rarityLabel}
                </span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-slate-300">
                  {selectedPlushie.eventShopCost
                    ? `Evento · ${selectedPlushie.eventShopCost} FS`
                    : `${selectedPlushie.probability}% base`}
                </span>
              </div>

              <h3 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {isSelectedCaptured ? selectedPlushie.fullName : 'Personaje sin descubrir'}
              </h3>

              <p className="mt-1 text-xs font-medium text-slate-400">
                {isSelectedCaptured
                  ? `${selectedPlushie.teamLabel} · Dorsal ${selectedPlushie.jerseyNumber} · ${selectedPlushie.kickStyleLabel}`
                  : selectedPlushie.eventShopCost
                    ? `Canjéalo en la Tienda de Evento por ${selectedPlushie.eventShopCost} Fichajes Supremos`
                    : `Gira la ruleta para capturar al personaje N.º ${selectedPlushie.dexNumber}`}
              </p>

              <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                {isSelectedCaptured
                  ? selectedPlushie.description
                  : selectedPlushie.eventShopCost
                    ? `Personaje mítico exclusivo de la Tienda de Personajes de Evento. Reúne ${selectedPlushie.eventShopCost} Fichajes Supremos para desbloquearlo.`
                    : `Este peluche de rareza ${selectedPlushie.rarityLabel} aparece en la ruleta con un ${selectedPlushie.probability}% de probabilidad base. Cuando lo consigas, se revelará su ficha completa aquí.`}
              </p>

              {/* Stats Grid */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/10 pt-4">
                <div>
                  <p className="text-xs text-slate-400">En vitrina</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                    {selectedCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Capturados</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-200">
                    {selectedEntry?.totalObtained ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Por clic</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-400">
                    +{selectedPlushie.clickReward} F
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Valor venta</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-amber-300">
                    {selectedPlushie.sellValue} F
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Inspector Footer Actions */}
          <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            {isSelectedCaptured ? (
              <>
                <span className="text-xs text-slate-400">
                  Registrado el{' '}
                  {new Date(selectedEntry!.firstObtainedAt).toLocaleDateString('es-ES', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onFreeKickWithCharacter(selectedId)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Target className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tiro Libre</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onTrainWithCharacter(selectedId)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Entrenar (+{selectedPlushie.clickReward} F)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetFeatured(selectedId)}
                    disabled={isSelectedFeatured}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelectedFeatured
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default'
                        : 'bg-white/10 hover:bg-white/15 text-white cursor-pointer'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isSelectedFeatured ? 'Destacado' : 'Destacar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSellOne(selectedId)}
                    disabled={selectedCount <= 1}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      selectedCount > 1
                        ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-white/10 cursor-pointer'
                        : 'bg-slate-800/50 text-slate-500 border border-white/5 cursor-not-allowed'
                    }`}
                    title={
                      selectedCount > 1
                        ? `Vender 1 copia repetida por ${selectedPlushie.sellValue} fichas`
                        : 'Necesitas al menos 2 copias para vender un repetido'
                    }
                  >
                    <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="tabular-nums">Vender (+{selectedPlushie.sellValue} F)</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Lock className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>Entrada bloqueada · Consíguelo girando la ruleta para desbloquear.</span>
              </div>
            )}
          </div>
        </article>
      </div>

      {/* Collector Milestones + Recent History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#131E36] p-6 border border-white/10">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-white">
              Objetivos de Coleccionista
            </h3>
          </div>

          <div className="divide-y divide-white/10">
            {milestones.map((m) => (
              <div
                key={m.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      m.done ? 'text-emerald-400' : 'text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        m.done ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {m.title}
                    </p>
                    <p className="text-xs text-slate-400">{m.detail}</p>
                  </div>
                </div>
                <span
                  className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                    m.done ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                >
                  {m.done ? 'Completado' : m.progressText}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#131E36] p-6 border border-white/10">
          <h3 className="font-display text-lg font-bold text-white mb-4">
            Últimos Giros de la Ruleta
          </h3>

          {progress.history.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              Aún no has girado la ruleta. ¡Haz tu primera tirada para ver el historial!
            </p>
          ) : (
            <div className="divide-y divide-white/10 max-h-64 overflow-y-auto pr-1">
              {progress.history.slice(0, 12).map((item) => {
                const plushie = PLUSHIES[item.plushieId];
                const timeStr = new Date(item.timestamp).toLocaleTimeString('es-ES', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });

                return (
                  <div
                    key={item.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PlushieImage
                        plushie={plushie}
                        sizeClass="w-9 h-9"
                        roundedClass="rounded-lg"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">
                          {plushie.fullName}
                        </p>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                          <span className={getRarityTextClass(plushie.rarity)}>
                            {plushie.rarityLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.wasNew ? 'Nuevo registro' : 'Repetido'}</span>
                          {item.reactionTriggered && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                                <Flame className="w-3 h-3" aria-hidden="true" />
                                <span>Reacción</span>
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                      {timeStr}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
