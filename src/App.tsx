import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CircleDot,
  Coins,
  Crown,
  Flame,
  Gem,
  Hand,
  Layers,
  RotateCcw,
  ShoppingBag,
  Swords,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CollectionSection } from './components/CollectionSection';
import { EventShopSection } from './components/EventShopSection';
import { FreeKickArena } from './components/FreeKickArena';
import { MatchArena } from './components/MatchArena';
import { OddsAndRulesView } from './components/OddsAndRulesView';
import { PlushieImage } from './components/PlushieImage';
import { ResultOverlay } from './components/ResultOverlay';
import { RouletteWheel } from './components/RouletteWheel';
import { TrainingArena } from './components/TrainingArena';
import {
  BOOSTED_WHEEL_SECTORS,
  CHEMICAL_REACTIONS,
  INITIAL_SAVED_PROGRESS,
  LUCK_BOOST_DURATION_MS,
  NORMAL_WHEEL_SECTORS,
  PLUSHIES,
  PLUSHIE_LIST,
  SPIN_COST,
  SUPREME_BOOSTED_WHEEL_SECTORS,
  SUPREME_SPIN_COST,
  SUPREME_WHEEL_SECTORS,
} from './data/plushies';
import {
  ActiveSection,
  GameState,
  PlushieDef,
  PlushieId,
  Rarity,
  SavedProgress,
  SpinHistoryItem,
  WheelType,
} from './types/game';
import { soundEngine } from './utils/sound';

const STORAGE_KEY = 'peluchespin_progress_v1';

function loadSavedProgress(): SavedProgress {
  if (typeof window === 'undefined') return INITIAL_SAVED_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SAVED_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      ...INITIAL_SAVED_PROGRESS,
      ...parsed,
      supremeFichajes: typeof parsed.supremeFichajes === 'number' ? parsed.supremeFichajes : 0,
      freeKickGoals: typeof parsed.freeKickGoals === 'number' ? parsed.freeKickGoals : 0,
      freeKickAttempts: typeof parsed.freeKickAttempts === 'number' ? parsed.freeKickAttempts : 0,
      matchWins: typeof parsed.matchWins === 'number' ? parsed.matchWins : 0,
      matchPlayed: typeof parsed.matchPlayed === 'number' ? parsed.matchPlayed : 0,
      collection: {
        isagi_team_z: parsed.collection?.isagi_team_z ?? null,
        kunigami_team_z: parsed.collection?.kunigami_team_z ?? null,
        bachira_team_z: parsed.collection?.bachira_team_z ?? null,
        isagi: parsed.collection?.isagi ?? null,
        nagi: parsed.collection?.nagi ?? null,
        reo_team_v: parsed.collection?.reo_team_v ?? null,
        barou_team_x: parsed.collection?.barou_team_x ?? null,
        itoshi_rin: parsed.collection?.itoshi_rin ?? null,
        yukimiya_sub20: parsed.collection?.yukimiya_sub20 ?? null,
        reo_sub20: parsed.collection?.reo_sub20 ?? null,
        rin_sub20: parsed.collection?.rin_sub20 ?? null,
        barou_sanrio: parsed.collection?.barou_sanrio ?? null,
      },
      history: Array.isArray(parsed.history) ? parsed.history : [],
      luckBoostExpiresAt:
        typeof parsed.luckBoostExpiresAt === 'number' ? parsed.luckBoostExpiresAt : null,
      activeReactionName: parsed.activeReactionName ?? null,
    };
  } catch {
    return INITIAL_SAVED_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(loadSavedProgress);
  const [gameState, setGameState] = useState<GameState>(GameState.TITLE_MENU);
  const [activeSection, setActiveSection] = useState<ActiveSection>('ruleta');
  const [wheelType, setWheelType] = useState<WheelType>('clasica');
  const [selectedDexId, setSelectedDexId] = useState<PlushieId>('isagi_team_z');
  const [activeTraineeId, setActiveTraineeId] = useState<PlushieId | null>(null);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [quickCoinPop, setQuickCoinPop] = useState<number | null>(null);
  const [rewardModal, setRewardModal] = useState<{
    plushie: PlushieDef;
    wasNew: boolean;
    reactionTriggered: string | null;
    effectiveProbability: number;
  } | null>(null);

  useEffect(() => {
    soundEngine.setEnabled(progress.soundEnabled);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const isLuckBoostActive =
    progress.luckBoostExpiresAt !== null && progress.luckBoostExpiresAt > nowMs;

  const boostSecondsLeft = isLuckBoostActive
    ? Math.max(0, Math.ceil((progress.luckBoostExpiresAt! - nowMs) / 1000))
    : 0;

  useEffect(() => {
    if (progress.luckBoostExpiresAt === null) return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (progress.luckBoostExpiresAt !== null && current >= progress.luckBoostExpiresAt) {
        setProgress((prev) => ({
          ...prev,
          luckBoostExpiresAt: null,
          activeReactionName: null,
        }));
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [progress.luckBoostExpiresAt]);

  const unlockedCount = PLUSHIE_LIST.filter(
    (p) => (progress.collection[p.id]?.totalObtained ?? 0) > 0
  ).length;

  const activeSectors =
    wheelType === 'supremos'
      ? isLuckBoostActive
        ? SUPREME_BOOSTED_WHEEL_SECTORS
        : SUPREME_WHEEL_SECTORS
      : isLuckBoostActive
        ? BOOSTED_WHEEL_SECTORS
        : NORMAL_WHEEL_SECTORS;

  const activeSpinCost = wheelType === 'supremos' ? SUPREME_SPIN_COST : SPIN_COST;
  const activeCurrencyBalance =
    wheelType === 'supremos' ? progress.supremeFichajes : progress.coins;

  const handleToggleSound = () => {
    setProgress((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
    }));
  };

  const handleSpinStart = (): boolean => {
    if (isSpinning || activeCurrencyBalance < activeSpinCost) return false;
    setIsSpinning(true);
    setRewardModal(null);
    setProgress((prev) => ({
      ...prev,
      coins: wheelType === 'clasica' ? prev.coins - activeSpinCost : prev.coins,
      supremeFichajes:
        wheelType === 'supremos' ? prev.supremeFichajes - activeSpinCost : prev.supremeFichajes,
    }));
    return true;
  };

  const handleSpinComplete = (wonPlushieId: PlushieId) => {
    const wonPlushie = PLUSHIES[wonPlushieId];
    const now = Date.now();
    const wasBoostedForSpin =
      progress.luckBoostExpiresAt !== null && progress.luckBoostExpiresAt > now;
    const effectiveProbability =
      wheelType === 'supremos'
        ? wasBoostedForSpin
          ? wonPlushie.supremeBoostedProbability ?? wonPlushie.boostedProbability
          : wonPlushie.supremeProbability ?? wonPlushie.probability
        : wasBoostedForSpin
          ? wonPlushie.boostedProbability
          : wonPlushie.probability;

    const existing = progress.collection[wonPlushie.id];
    const wasNew = !existing || existing.totalObtained === 0;

    const nextCollection = {
      ...progress.collection,
      [wonPlushie.id]: existing
        ? {
            ...existing,
            count: existing.count + 1,
            totalObtained: existing.totalObtained + 1,
          }
        : {
            plushieId: wonPlushie.id,
            count: 1,
            totalObtained: 1,
            firstObtainedAt: now,
          },
    };

    // Check Chemical Reaction: pulling a Team Z character when at least 2 distinct Team Z members are owned
    let reactionTriggered: string | null = null;
    const matchedReaction = CHEMICAL_REACTIONS.find(
      (r) => r.teamGroup === wonPlushie.teamGroup
    );
    if (matchedReaction) {
      const unlockedTeamMembers = matchedReaction.members.filter(
        (memberId) => (nextCollection[memberId]?.totalObtained ?? 0) > 0
      ).length;
      if (unlockedTeamMembers >= matchedReaction.minRequired) {
        reactionTriggered = matchedReaction.name;
      }
    }

    const historyItem: SpinHistoryItem = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      plushieId: wonPlushie.id,
      rarity: wonPlushie.rarity,
      timestamp: now,
      wasNew,
      reactionTriggered: reactionTriggered ?? undefined,
      wheelType,
    };

    setNowMs(now);
    setProgress((prev) => ({
      ...prev,
      totalSpins: prev.totalSpins + 1,
      featuredPlushieId: prev.featuredPlushieId ?? wonPlushie.id,
      collection: nextCollection,
      history: [historyItem, ...prev.history].slice(0, 40),
      luckBoostExpiresAt: reactionTriggered
        ? now + LUCK_BOOST_DURATION_MS
        : prev.luckBoostExpiresAt,
      activeReactionName: reactionTriggered ?? prev.activeReactionName,
    }));

    if (reactionTriggered) {
      soundEngine.playReactionBoost();
    } else if (wonPlushie.rarity === Rarity.MITICO) {
      soundEngine.playMythicWin();
    } else if (wonPlushie.rarity === Rarity.LEGENDARIO) {
      soundEngine.playLegendaryWin();
    } else if (wonPlushie.rarity === Rarity.EPICO) {
      soundEngine.playEpicWin();
    } else {
      soundEngine.playCommonWin();
    }

    setIsSpinning(false);
    setSelectedDexId(wonPlushie.id);
    if (!activeTraineeId) {
      setActiveTraineeId(wonPlushie.id);
    }
    setRewardModal({
      plushie: wonPlushie,
      wasNew,
      reactionTriggered,
      effectiveProbability,
    });
  };

  const handleSellOne = (plushieId: PlushieId) => {
    const plushie = PLUSHIES[plushieId];
    const entry = progress.collection[plushieId];
    if (!entry || entry.count <= 1) return;

    soundEngine.playCoinTap();
    setProgress((prev) => {
      const current = prev.collection[plushieId];
      if (!current || current.count <= 1) return prev;
      return {
        ...prev,
        coins: prev.coins + plushie.sellValue,
        collection: {
          ...prev.collection,
          [plushieId]: {
            ...current,
            count: current.count - 1,
          },
        },
      };
    });
  };

  const handleSetFeatured = (plushieId: PlushieId) => {
    setActiveTraineeId(plushieId);
    setProgress((prev) => ({
      ...prev,
      featuredPlushieId: plushieId,
    }));
  };

  const handleCharacterClickReward = (plushieId: PlushieId) => {
    const plushie = PLUSHIES[plushieId];
    if ((progress.collection[plushieId]?.totalObtained ?? 0) <= 0) return;

    soundEngine.playCoinTap();
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + plushie.clickReward,
      supremeFichajes: prev.supremeFichajes + plushie.supremeClickReward,
    }));
  };

  const handleQuickSidebarTrain = (plushieId: PlushieId) => {
    handleCharacterClickReward(plushieId);
    setQuickCoinPop(Date.now());
    window.setTimeout(() => {
      setQuickCoinPop(null);
    }, 320);
  };

  const handleFreeKickAttempt = () => {
    setProgress((prev) => ({
      ...prev,
      freeKickAttempts: prev.freeKickAttempts + 1,
    }));
  };

  const handleFreeKickGoal = (coinsAwarded: number) => {
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + coinsAwarded,
      freeKickGoals: prev.freeKickGoals + 1,
    }));
  };

  const handleMatchComplete = ({
    won,
    coinsEarned,
    supremeEarned,
  }: {
    won: boolean;
    draw: boolean;
    coinsEarned: number;
    supremeEarned: number;
  }) => {
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + coinsEarned,
      supremeFichajes: prev.supremeFichajes + supremeEarned,
      matchPlayed: prev.matchPlayed + 1,
      matchWins: prev.matchWins + (won ? 1 : 0),
    }));
  };

  const handleBuyEventPlushie = (plushieId: PlushieId, cost: number): boolean => {
    if (progress.supremeFichajes < cost) return false;
    const now = Date.now();
    soundEngine.playMythicWin();
    setProgress((prev) => {
      if (prev.supremeFichajes < cost) return prev;
      const existing = prev.collection[plushieId];
      return {
        ...prev,
        supremeFichajes: prev.supremeFichajes - cost,
        featuredPlushieId: prev.featuredPlushieId ?? plushieId,
        collection: {
          ...prev.collection,
          [plushieId]: existing
            ? {
                ...existing,
                count: existing.count + 1,
                totalObtained: existing.totalObtained + 1,
              }
            : {
                plushieId,
                count: 1,
                totalObtained: 1,
                firstObtainedAt: now,
              },
        },
      };
    });
    setSelectedDexId(plushieId);
    setActiveTraineeId(plushieId);
    return true;
  };

  const handleResetProgress = () => {
    setProgress(INITIAL_SAVED_PROGRESS);
    setActiveTraineeId(null);
    setRewardModal(null);
    setConfirmResetOpen(false);
    setActiveSection('ruleta');
  };

  const openEgodexEntry = (id: PlushieId) => {
    setSelectedDexId(id);
    setActiveSection('egodex');
  };

  const renderRarityBadgeIcon = (rarity: Rarity) => {
    if (rarity === Rarity.MITICO) {
      return <Gem className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" aria-hidden="true" />;
    }
    if (rarity === Rarity.LEGENDARIO) {
      return <Trophy className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />;
    }
    if (rarity === Rarity.EPICO) {
      return <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />;
    }
    if (rarity === Rarity.COMUN) {
      return <CircleDot className="w-3.5 h-3.5 text-blue-400 shrink-0" aria-hidden="true" />;
    }
    return <Layers className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />;
  };

  const getRarityTextClass = (rarity: Rarity) => {
    if (rarity === Rarity.MITICO) return 'text-fuchsia-300';
    if (rarity === Rarity.LEGENDARIO) return 'text-rose-400';
    if (rarity === Rarity.EPICO) return 'text-amber-300';
    if (rarity === Rarity.COMUN) return 'text-blue-300';
    return 'text-slate-300';
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const navItems: ReadonlyArray<{ id: ActiveSection; label: string }> = [
    { id: 'ruleta', label: 'Ruleta' },
    { id: 'tienda_evento', label: 'Tienda Evento' },
    { id: 'tiro_libre', label: 'Tiro Libre' },
    { id: 'partidos', label: 'Partidos' },
    { id: 'entrenar', label: 'Entrenar' },
    { id: 'egodex', label: 'Egodex' },
    { id: 'reglas', label: 'Reglas' },
  ];

  // Title Menu Screen
  if (gameState === GameState.TITLE_MENU) {
    const hasSave = progress.totalSpins > 0;

    return (
      <div className="min-h-screen bg-[#0B1324] text-slate-100 flex flex-col">
        <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-white/10">
          <span className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            PelucheSpin
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setGameState(GameState.PLAYING);
                }}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => setGameState(GameState.PLAYING)}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {hasSave ? 'Continuar partida' : 'Jugar ahora'}
          </button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-5 space-y-6">
            <p className="text-sm font-semibold text-amber-400">
              Coleccionable de Peluches · Ruleta, Tiro Libre, Partidos y Egodex
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.1] text-balance">
              Gira la ruleta y completa tu Egodex de peluches
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-xl">
              Reúne al trío del <strong className="text-slate-200">Team Z</strong> o la dupla del{' '}
              <strong className="text-purple-300">Team V (Nagi y Reo)</strong>, canjea al mítico{' '}
              <strong className="text-rose-300">Barou Sanrio</strong> en la Tienda de Evento por 1000
              Fichajes Supremos, desafía a <strong className="text-sky-300">Gagamaru</strong> o
              juega <strong className="text-amber-300">Partidos 5v5 por turnos</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => setGameState(GameState.PLAYING)}
                className="px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-display text-base font-extrabold transition-all shadow-[0_12px_32px_rgba(245,158,11,0.25)] whitespace-nowrap cursor-pointer"
              >
                {hasSave ? 'Continuar colección' : 'Empezar a jugar'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSection('partidos');
                  setGameState(GameState.PLAYING);
                }}
                className="px-6 py-3.5 rounded-xl bg-[#131E36] hover:bg-[#1B2A4A] text-white font-semibold text-sm border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                Jugar Partidos
              </button>
            </div>

            {hasSave && (
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                Progreso guardado: {unlockedCount}/{PLUSHIE_LIST.length} registrados ·{' '}
                {progress.coins} fichas · {progress.freeKickGoals} goles · {progress.matchWins}{' '}
                victorias
              </p>
            )}
          </div>

          {/* Right Plushie Showcase (11 plushies in balanced 4-column desktop grid) */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 items-stretch">
            {PLUSHIE_LIST.map((plushie) => {
              const isMythic = plushie.rarity === Rarity.MITICO;
              const isLegendary = plushie.rarity === Rarity.LEGENDARIO;
              const isEpic = plushie.rarity === Rarity.EPICO;
              const isCommon = plushie.rarity === Rarity.COMUN;

              return (
                <div
                  key={plushie.id}
                  className={`rounded-2xl bg-[#131E36] p-3.5 border flex flex-col items-center text-center ${
                    isMythic
                      ? 'border-purple-400/55'
                      : isLegendary
                        ? 'border-rose-500/50'
                        : isEpic
                          ? 'border-amber-400/40'
                          : isCommon
                            ? 'border-blue-400/30'
                            : 'border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-1 text-[11px] font-semibold mb-2.5">
                    {renderRarityBadgeIcon(plushie.rarity)}
                    <span className={getRarityTextClass(plushie.rarity)}>
                      {plushie.rarityLabel}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-white">
                      {plushie.eventShopCost
                        ? `${plushie.eventShopCost} FS`
                        : `${plushie.probability}%`}
                    </span>
                  </div>

                  <PlushieImage
                    plushie={plushie}
                    sizeClass="w-20 h-20"
                    roundedClass="rounded-2xl"
                  />

                  <span className="mt-2.5 font-mono text-[11px] text-slate-400 tabular-nums">
                    N.º {plushie.dexNumber}
                  </span>
                  <h2 className="mt-0.5 font-display text-sm font-bold text-white leading-snug">
                    {plushie.fullName}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    +{plushie.clickReward} F/clic
                  </p>
                </div>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  const featuredPlushie = progress.featuredPlushieId
    ? PLUSHIES[progress.featuredPlushieId]
    : null;

  const teamZReaction = CHEMICAL_REACTIONS[0];
  const teamZUnlockedCount = teamZReaction.members.filter(
    (id) => (progress.collection[id]?.totalObtained ?? 0) > 0
  ).length;
  const teamVReaction = CHEMICAL_REACTIONS[1];
  const teamVUnlockedCount = teamVReaction.members.filter(
    (id) => (progress.collection[id]?.totalObtained ?? 0) > 0
  ).length;

  return (
    <div className="min-h-screen bg-[#0B1324] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="w-full border-b border-white/10 bg-[#0B1324]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setGameState(GameState.TITLE_MENU)}
            className="font-display text-xl font-extrabold tracking-tight text-white hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            PelucheSpin
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Navegación del juego"
          >
            {navItems.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeSection === tab.id
                    ? 'text-white border-amber-400 font-semibold'
                    : 'text-slate-400 border-transparent hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            disabled={isSpinning}
            className="px-4 py-2 rounded-lg bg-[#131E36] hover:bg-[#1B2A4A] text-slate-200 border border-white/10 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            Reiniciar
          </button>
        </div>

        {/* Mobile navigation row */}
        <div className="md:hidden border-t border-white/10 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Workspace HUD Bar */}
      <div className="w-full border-b border-white/10 bg-[#101A30]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span className="text-slate-400">Fichas:</span>
              <span className="font-mono font-bold tabular-nums text-white text-base">
                {progress.coins}
              </span>
            </div>

            <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-2">
              <Gem className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
              <span className="text-slate-400">Supremos:</span>
              <span className="font-mono font-bold tabular-nums text-fuchsia-300 text-base">
                {progress.supremeFichajes}
              </span>
            </div>

            <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={() => setActiveSection('egodex')}
              className="flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              <span className="text-slate-400">Egodex:</span>
              <span className="font-mono font-bold tabular-nums text-emerald-400">
                {unlockedCount}/{PLUSHIE_LIST.length}
              </span>
            </button>

            <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={() => setActiveSection('tiro_libre')}
              className="flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
            >
              <Target className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span className="text-slate-400">Goles:</span>
              <span className="font-mono font-bold tabular-nums text-sky-300">
                {progress.freeKickGoals}
              </span>
            </button>

            {isLuckBoostActive && (
              <>
                <span className="text-slate-700 hidden sm:inline" aria-hidden="true">
                  |
                </span>
                <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
                  <Flame className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <span>Suerte +</span>
                  <span className="font-mono tabular-nums">
                    {formatTimer(boostSecondsLeft)}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveSection('tienda_evento')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-fuchsia-200 border border-purple-500/35 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-fuchsia-300" aria-hidden="true" />
              <span>Tienda Evento</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('partidos')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              <span>Partidos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('tiro_libre')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-500/30 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Target className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              <span>Tiro Libre</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#131E36] hover:bg-[#1B2A4A] text-slate-300 border border-white/10 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              aria-label={progress.soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
            >
              {progress.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {progress.soundEnabled ? 'Sonido' : 'Silencio'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeSection === 'ruleta' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Dominant Anchor: Roulette Wheel */}
            <div className="lg:col-span-7 rounded-2xl bg-[#131E36] p-6 sm:p-8 border border-white/10 flex flex-col items-center">
              <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {wheelType === 'supremos' ? 'Fichajes Supremos' : 'Ruleta de Peluches'}
                  </h1>
                  <p className="text-sm text-slate-400 mt-0.5">
                    {wheelType === 'supremos'
                      ? `Solo personajes Épicos, Legendarios y Míticos (${SUPREME_SPIN_COST} Fichajes Supremos).`
                      : `Cada giro cuesta ${SPIN_COST} fichas y otorga un peluche garantizado.`}
                  </p>
                </div>

                {/* Roulette Selector */}
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0F182C] border border-white/10 shrink-0 self-start sm:self-auto"
                  role="tablist"
                  aria-label="Tipo de ruleta"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={wheelType === 'clasica'}
                    disabled={isSpinning}
                    onClick={() => setWheelType('clasica')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                      wheelType === 'clasica'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ruleta Clásica
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={wheelType === 'supremos'}
                    disabled={isSpinning}
                    onClick={() => setWheelType('supremos')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                      wheelType === 'supremos'
                        ? 'bg-purple-600 text-white'
                        : 'text-fuchsia-300 hover:text-white'
                    }`}
                  >
                    <Gem className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Fichajes Supremos</span>
                  </button>
                </div>
              </div>

              <RouletteWheel
                key={wheelType}
                wheelType={wheelType}
                currencyBalance={activeCurrencyBalance}
                spinCost={activeSpinCost}
                isSpinning={isSpinning}
                sectors={activeSectors}
                isLuckBoostActive={isLuckBoostActive}
                boostSecondsLeft={boostSecondsLeft}
                onSpinStart={handleSpinStart}
                onSpinComplete={handleSpinComplete}
              />
            </div>

            {/* Right Panel: Quick Click-to-Earn + Chemical Reaction + Compact Egodex */}
            <aside className="lg:col-span-5 space-y-5">
              {/* Click-to-Earn Selected Character Card */}
              <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="font-display text-base font-bold text-white">
                    Peluche Seleccionado
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveSection('entrenar')}
                    className="text-xs font-semibold text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
                  >
                    Ir a Entrenar
                  </button>
                </div>

                {featuredPlushie ? (
                  <button
                    type="button"
                    onClick={() => handleQuickSidebarTrain(featuredPlushie.id)}
                    className="relative w-full text-left rounded-xl bg-[#0F182C] hover:bg-[#172440] active:scale-[0.98] border border-white/10 p-3.5 flex items-center gap-4 transition-all cursor-pointer select-none"
                    title={`Haz clic para ganar +${featuredPlushie.clickReward} fichas`}
                  >
                    <PlushieImage
                      plushie={featuredPlushie}
                      sizeClass="w-20 h-20 shrink-0"
                      roundedClass="rounded-xl"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        {renderRarityBadgeIcon(featuredPlushie.rarity)}
                        <span className={getRarityTextClass(featuredPlushie.rarity)}>
                          {featuredPlushie.rarityLabel}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-amber-300">
                          +{featuredPlushie.clickReward} F
                          {featuredPlushie.supremeClickReward > 0 && (
                            <span className="text-fuchsia-300">
                              {' '}
                              · +{featuredPlushie.supremeClickReward} FS
                            </span>
                          )}
                        </span>
                      </div>
                      <p className="mt-1 font-display text-base font-bold text-white truncate">
                        {featuredPlushie.fullName}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                        <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          Toca para sumar +{featuredPlushie.clickReward} F
                          {featuredPlushie.supremeClickReward > 0
                            ? ` y +${featuredPlushie.supremeClickReward} supremos`
                            : ''}
                        </span>
                      </p>
                    </div>

                    {quickCoinPop && (
                      <span className="absolute top-2.5 right-3 font-mono text-sm font-extrabold text-amber-300 animate-modal-pop">
                        +{featuredPlushie.clickReward} F
                        {featuredPlushie.supremeClickReward > 0 && (
                          <span className="ml-1 text-fuchsia-300">
                            +{featuredPlushie.supremeClickReward} FS
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                ) : (
                  <p className="text-sm text-slate-400">
                    Gira la ruleta para capturar tu primer personaje y ganar fichas al tocarlo.
                  </p>
                )}
              </div>

              {/* Chemical Reactions Panel */}
              <div
                className={`rounded-2xl bg-[#131E36] p-5 border ${
                  isLuckBoostActive ? 'border-amber-400/50' : 'border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <Flame
                      className={`w-4 h-4 ${
                        isLuckBoostActive ? 'text-amber-400' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-base font-bold text-white">
                      Reacciones Químicas
                    </h2>
                  </div>

                  {isLuckBoostActive ? (
                    <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
                      Activa · {formatTimer(boostSecondsLeft)}
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-400">
                      Team Z: {Math.min(teamZUnlockedCount, 2)}/2 min.
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {teamZReaction.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                  {teamZReaction.members.map((memberId) => {
                    const member = PLUSHIES[memberId];
                    const hasMember = (progress.collection[memberId]?.totalObtained ?? 0) > 0;
                    return (
                      <div
                        key={memberId}
                        className={`flex items-center gap-1.5 ${
                          hasMember ? 'text-emerald-300' : 'text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="font-medium">{member.name}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-purple-300">
                      {teamVReaction.name}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-slate-400">
                      Team V: {teamVUnlockedCount}/2
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {teamVReaction.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    {teamVReaction.members.map((memberId) => {
                      const member = PLUSHIES[memberId];
                      const hasMember = (progress.collection[memberId]?.totalObtained ?? 0) > 0;
                      return (
                        <div
                          key={memberId}
                          className={`flex items-center gap-1.5 ${
                            hasMember ? 'text-purple-300' : 'text-slate-500'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="font-medium">{member.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Compact Egodex List right beside the wheel */}
              <div className="rounded-2xl bg-[#131E36] p-5 border border-white/10">
                <div className="flex items-center justify-between gap-3 mb-3.5">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-white">
                      Lista Egodex
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-bold tabular-nums text-emerald-400">
                    {unlockedCount}/{PLUSHIE_LIST.length} registrados
                  </span>
                </div>

                <div className="divide-y divide-white/10">
                  {PLUSHIE_LIST.map((plushie) => {
                    const entry = progress.collection[plushie.id];
                    const isCaptured = (entry?.totalObtained ?? 0) > 0;
                    const count = entry?.count ?? 0;
                    const isSupremeEligible =
                      plushie.rarity === Rarity.EPICO ||
                      plushie.rarity === Rarity.LEGENDARIO ||
                      plushie.rarity === Rarity.MITICO;
                    const currentProb =
                      wheelType === 'supremos'
                        ? isSupremeEligible
                          ? isLuckBoostActive
                            ? plushie.supremeBoostedProbability ?? 0
                            : plushie.supremeProbability ?? 0
                          : 0
                        : isLuckBoostActive
                          ? plushie.boostedProbability
                          : plushie.probability;

                    return (
                      <div key={plushie.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEgodexEntry(plushie.id)}
                            className="shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-xl"
                            title={`Ver ficha N.º ${plushie.dexNumber} en la Egodex`}
                          >
                            <PlushieImage
                              plushie={plushie}
                              sizeClass="w-12 h-12"
                              roundedClass="rounded-xl"
                              silhouette={!isCaptured}
                            />
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openEgodexEntry(plushie.id)}
                                className="flex items-center gap-1.5 min-w-0 text-left hover:text-blue-300 transition-colors cursor-pointer"
                              >
                                <span className="font-mono text-[11px] font-bold tabular-nums text-slate-400 shrink-0">
                                  #{plushie.dexNumber}
                                </span>
                                <span className="font-display font-bold text-sm text-white truncate">
                                  {isCaptured ? plushie.fullName : '??? (Sin capturar)'}
                                </span>
                              </button>

                              <span
                                className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                                  plushie.eventShopCost
                                    ? 'text-fuchsia-300'
                                    : wheelType === 'supremos' && currentProb === 0
                                      ? 'text-slate-600'
                                      : isLuckBoostActive && currentProb > plushie.probability
                                        ? 'text-amber-300'
                                        : getRarityTextClass(plushie.rarity)
                                }`}
                              >
                                {plushie.eventShopCost ? `${plushie.eventShopCost} FS` : `${currentProb}%`}
                              </span>
                            </div>

                            <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-slate-400">
                              <div className="flex items-center gap-1.5">
                                {renderRarityBadgeIcon(plushie.rarity)}
                                <span className={getRarityTextClass(plushie.rarity)}>
                                  {plushie.rarityLabel}
                                </span>
                                <span className="text-slate-600" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono tabular-nums text-slate-300">
                                  +{plushie.clickReward} F
                                </span>
                              </div>

                              {isCaptured ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-mono font-semibold tabular-nums">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>x{count}</span>
                                </span>
                              ) : (
                                <span className="text-slate-500">Faltante</span>
                              )}
                            </div>

                            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  plushie.rarity === Rarity.MITICO
                                    ? 'bg-purple-400'
                                    : plushie.rarity === Rarity.LEGENDARIO
                                      ? 'bg-rose-500'
                                      : plushie.rarity === Rarity.EPICO
                                        ? 'bg-amber-400'
                                        : plushie.rarity === Rarity.COMUN
                                          ? 'bg-blue-500'
                                          : 'bg-slate-400'
                                }`}
                                style={{
                                  width: `${
                                    plushie.eventShopCost
                                      ? Math.min(
                                          100,
                                          Math.round(
                                            (progress.supremeFichajes / plushie.eventShopCost) * 100
                                          )
                                        )
                                      : currentProb
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        {count > 1 && (
                          <div className="mt-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleSellOne(plushie.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-white/10 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="tabular-nums">
                                Vender (+{plushie.sellValue} F)
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        )}

        {activeSection === 'tienda_evento' && (
          <EventShopSection
            progress={progress}
            onBuyEventPlushie={handleBuyEventPlushie}
            onGoToTraining={() => setActiveSection('entrenar')}
            onGoToFreeKick={(id) => {
              setActiveTraineeId(id);
              handleSetFeatured(id);
              setActiveSection('tiro_libre');
            }}
            onGoToMatches={() => setActiveSection('partidos')}
          />
        )}

        {activeSection === 'tiro_libre' && (
          <FreeKickArena
            progress={progress}
            selectedShooterId={activeTraineeId ?? progress.featuredPlushieId}
            onSelectShooter={(id) => {
              setActiveTraineeId(id);
              handleSetFeatured(id);
            }}
            onGoalScored={handleFreeKickGoal}
            onShotAttempted={handleFreeKickAttempt}
            onGoToRoulette={() => setActiveSection('ruleta')}
          />
        )}

        {activeSection === 'partidos' && (
          <MatchArena
            progress={progress}
            onMatchComplete={handleMatchComplete}
            onGoToRoulette={() => setActiveSection('ruleta')}
          />
        )}

        {activeSection === 'entrenar' && (
          <TrainingArena
            progress={progress}
            activeTraineeId={activeTraineeId ?? progress.featuredPlushieId}
            onSelectTrainee={(id) => {
              setActiveTraineeId(id);
              handleSetFeatured(id);
            }}
            onCharacterClick={handleCharacterClickReward}
            onGoToRoulette={() => setActiveSection('ruleta')}
          />
        )}

        {activeSection === 'egodex' && (
          <CollectionSection
            progress={progress}
            initialSelectedId={selectedDexId}
            onSetFeatured={handleSetFeatured}
            onSellOne={handleSellOne}
            onTrainWithCharacter={(id) => {
              setActiveTraineeId(id);
              handleSetFeatured(id);
              setActiveSection('entrenar');
            }}
            onFreeKickWithCharacter={(id) => {
              setActiveTraineeId(id);
              handleSetFeatured(id);
              setActiveSection('tiro_libre');
            }}
          />
        )}

        {activeSection === 'reglas' && (
          <OddsAndRulesView progress={progress} isLuckBoostActive={isLuckBoostActive} />
        )}
      </main>

      {/* Reward Modal after spin */}
      {rewardModal && (
        <ResultOverlay
          plushie={rewardModal.plushie}
          wasNew={rewardModal.wasNew}
          ownedCount={progress.collection[rewardModal.plushie.id]?.count ?? 1}
          reactionTriggered={rewardModal.reactionTriggered}
          effectiveProbability={rewardModal.effectiveProbability}
          onClose={() => setRewardModal(null)}
          onSellDuplicate={() => {
            handleSellOne(rewardModal.plushie.id);
            setRewardModal(null);
          }}
        />
      )}

      {/* Clean In-App Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#131E36] p-6 border border-white/15 shadow-2xl animate-modal-pop">
            <div className="flex items-center gap-2.5 text-amber-400 mb-3">
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              <h2 id="reset-dialog-title" className="font-display text-lg font-bold text-white">
                ¿Reiniciar tu Egodex?
              </h2>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Se borrarán tus peluches registrados, el historial de giros y volverás a empezar con
              300 fichas.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleResetProgress}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Sí, reiniciar partida
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
