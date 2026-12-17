import React, { useEffect, useRef, useState } from 'react';
import { Flame, Gem } from 'lucide-react';
import { PLUSHIES } from '../data/plushies';
import { PlushieId, Rarity, WheelSector, WheelType } from '../types/game';
import { soundEngine } from '../utils/sound';

interface RouletteWheelProps {
  wheelType: WheelType;
  currencyBalance: number;
  spinCost: number;
  isSpinning: boolean;
  sectors: WheelSector[];
  isLuckBoostActive: boolean;
  boostSecondsLeft: number;
  onSpinStart: () => boolean;
  onSpinComplete: (wonPlushieId: PlushieId) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDegFromTop: number) {
  const rad = (angleDegFromTop * Math.PI) / 180;
  return {
    x: cx + r * Math.sin(rad),
    y: cy - r * Math.cos(rad),
  };
}

function createSectorPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

export const RouletteWheel: React.FC<RouletteWheelProps> = ({
  wheelType,
  currencyBalance,
  spinCost,
  isSpinning,
  sectors,
  isLuckBoostActive,
  boostSecondsLeft,
  onSpinStart,
  onSpinComplete,
}) => {
  const initialAngle = 360 / sectors.length / 2;
  const [rotation, setRotation] = useState<number>(initialAngle);
  const [pointerKick, setPointerKick] = useState<boolean>(false);
  const [hoveredSector, setHoveredSector] = useState<number | null>(null);
  const [lockedSectors, setLockedSectors] = useState<WheelSector[] | null>(null);

  const rotationRef = useRef<number>(initialAngle);
  const animFrameRef = useRef<number | null>(null);
  const kickTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (kickTimeoutRef.current !== null) {
        window.clearTimeout(kickTimeoutRef.current);
      }
    };
  }, []);

  const isSupremos = wheelType === 'supremos';
  const displaySectors = isSpinning && lockedSectors ? lockedSectors : sectors;
  const sectorCount = displaySectors.length;
  const sectorAngle = 360 / sectorCount;

  const currentPointerAngle = ((360 - (rotation % 360)) % 360 + 360) % 360;
  const activeSectorIndex = Math.floor(currentPointerAngle / sectorAngle) % sectorCount;
  const activePlushie = PLUSHIES[displaySectors[activeSectorIndex].plushieId];

  const handleSpin = () => {
    if (isSpinning || currencyBalance < spinCost) return;

    const accepted = onSpinStart();
    if (!accepted) return;

    // Snapshot sectors for the duration of this spin so timer expiry mid-spin never causes mismatch
    const snapshot = [...sectors];
    setLockedSectors(snapshot);

    const count = snapshot.length;
    const anglePerSector = 360 / count;
    const winningSectorIndex = Math.floor(Math.random() * count);
    const wonPlushieId = snapshot[winningSectorIndex].plushieId;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const offsetInsideSector = 3 + Math.random() * (anglePerSector - 6);
    const targetWheelAngle = winningSectorIndex * anglePerSector + offsetInsideSector;

    const currentRot = rotationRef.current;
    const currentMod = ((currentRot % 360) + 360) % 360;
    const desiredMod = (360 - targetWheelAngle + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;

    if (prefersReducedMotion) {
      const nextRot = currentRot + 360 + deltaMod;
      rotationRef.current = nextRot;
      setRotation(nextRot);
      soundEngine.playPegTick();
      window.setTimeout(() => {
        setLockedSectors(null);
        onSpinComplete(wonPlushieId);
      }, 280);
      return;
    }

    const extraSpins = 6 * 360;
    const targetRot = currentRot + extraSpins + deltaMod;
    const duration = 4300;
    const startTime = performance.now();
    let lastPegStep = Math.floor(currentRot / anglePerSector);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutQuint(progress);
      const nextRot = currentRot + (targetRot - currentRot) * eased;

      rotationRef.current = nextRot;
      setRotation(nextRot);

      const currentPegStep = Math.floor(nextRot / anglePerSector);
      if (currentPegStep > lastPegStep) {
        lastPegStep = currentPegStep;
        soundEngine.playPegTick();
        setPointerKick(true);
        if (kickTimeoutRef.current !== null) {
          window.clearTimeout(kickTimeoutRef.current);
        }
        kickTimeoutRef.current = window.setTimeout(() => {
          setPointerKick(false);
        }, 65);
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
        setPointerKick(false);
        setLockedSectors(null);
        onSpinComplete(wonPlushieId);
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
  };

  const canSpin = !isSpinning && currencyBalance >= spinCost;
  const cx = 240;
  const cy = 240;
  const outerRadius = 216;
  const pegRadius = 209;

  const activeTextColor =
    activePlushie.rarity === Rarity.MITICO
      ? 'text-fuchsia-300'
      : activePlushie.rarity === Rarity.LEGENDARIO
        ? 'text-rose-400'
        : activePlushie.rarity === Rarity.EPICO
          ? 'text-amber-400'
          : activePlushie.rarity === Rarity.COMUN
            ? 'text-blue-300'
            : 'text-slate-300';

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const costUnit = isSupremos ? 'FS' : 'F';

  return (
    <div className="flex flex-col items-center w-full">
      {/* Supreme Roulette Banner */}
      {isSupremos && (
        <div className="mb-3 w-full max-w-md rounded-xl bg-purple-500/15 border border-purple-400/40 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Gem className="w-4 h-4 text-fuchsia-300 shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-fuchsia-200 truncate">
              Ruleta Fichajes Supremos · Solo Épico a Mítico
            </span>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-fuchsia-300 shrink-0">
            {currencyBalance} FS
          </span>
        </div>
      )}

      {/* Live Chemical Reaction Boost Notice */}
      {isLuckBoostActive && (
        <div className="mb-3 w-full max-w-md rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-amber-200 truncate">
              Reacción Química activa · Suerte aumentada
            </span>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-amber-300 shrink-0">
            {formatTimer(boostSecondsLeft)}
          </span>
        </div>
      )}

      {/* Live pointer readout above wheel */}
      <div className="mb-3 flex items-center gap-3 text-sm text-slate-300">
        <span className="text-slate-400">Casilla actual:</span>
        <span className={`font-semibold tabular-nums ${activeTextColor}`}>
          {activePlushie.name} ({activePlushie.rarityLabel})
        </span>
      </div>

      {/* Roulette Stage */}
      <div className="relative w-full max-w-[440px] aspect-square flex items-center justify-center select-none">
        {/* Top Pointer Flapper (12 o'clock) */}
        <div
          className="absolute -top-2 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
          style={{
            transform: `rotate(${pointerKick ? '-16deg' : '0deg'})`,
            transformOrigin: '50% 10px',
            transition: 'transform 60ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          aria-hidden="true"
        >
          <svg
            width="44"
            height="52"
            viewBox="0 0 44 52"
            className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
          >
            <path
              d="M22 49 L7 14 C5 8 10 2 22 2 C34 2 39 8 37 14 Z"
              fill={isSupremos ? '#C084FC' : '#F59E0B'}
              stroke={isSupremos ? '#FAF5FF' : '#FEF3C7'}
              strokeWidth="2.5"
            />
            <circle cx="22" cy="14" r="5" fill="#0B1324" />
          </svg>
        </div>

        {/* Outer Bezel Ring */}
        <div
          className={`relative w-full h-full rounded-full p-2.5 bg-[#16233E] shadow-[0_24px_60px_rgba(0,0,0,0.55)] ${
            isSupremos
              ? 'ring-2 ring-purple-400/70'
              : isLuckBoostActive
                ? 'ring-2 ring-amber-400/60'
                : 'ring-1 ring-white/15'
          }`}
        >
          {/* Rotating SVG Wheel */}
          <svg
            viewBox="0 0 480 480"
            className="w-full h-full rounded-full will-change-transform"
            style={{
              transform: `rotate(${rotation}deg)`,
            }}
            role="img"
            aria-label={
              isSupremos
                ? 'Ruleta Fichajes Supremos de 20 casillas con personajes Épico a Mítico'
                : 'Ruleta de 25 casillas de peluches con probabilidades dinámicas'
            }
          >
            <defs>
              <clipPath id="sector-avatar-clip-20">
                <circle cx="0" cy="0" r="14" />
              </clipPath>
              <radialGradient id="wheel-sheen" cx="50%" cy="50%" r="50%">
                <stop offset="65%" stopColor="rgba(255,255,255,0)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.22)" />
              </radialGradient>
            </defs>

            {/* Sectors */}
            {displaySectors.map((sector) => {
              const startAngle = sector.index * sectorAngle;
              const endAngle = startAngle + sectorAngle;
              const midAngle = startAngle + sectorAngle / 2;
              const plushie = PLUSHIES[sector.plushieId];
              const isMythic = plushie.rarity === Rarity.MITICO;
              const isLegendary = plushie.rarity === Rarity.LEGENDARIO;
              const isEpic = plushie.rarity === Rarity.EPICO;
              const isCommon = plushie.rarity === Rarity.COMUN;
              const isKunigami = plushie.id === 'kunigami_team_z';
              const isBachira = plushie.id === 'bachira_team_z';
              const isBarou = plushie.id === 'barou_team_x';
              const isHighlighted = !isSpinning && hoveredSector === sector.index;

              const isReoV = plushie.id === 'reo_team_v';
              const fillColor = isMythic
                ? isHighlighted
                  ? '#A855F7'
                  : '#7E22CE'
                : isLegendary
                  ? isHighlighted
                    ? '#E11D48'
                    : '#BE123C'
                  : isReoV
                    ? isHighlighted
                      ? '#9333EA'
                      : '#6B21A8'
                    : isBarou
                      ? isHighlighted
                        ? '#EA580C'
                        : '#C2410C'
                      : isEpic
                        ? isHighlighted
                          ? '#F59E0B'
                          : '#D97706'
                        : isCommon
                          ? isHighlighted
                            ? '#2563EB'
                            : '#1D4ED8'
                          : isKunigami
                            ? isHighlighted
                              ? '#475569'
                              : '#334155'
                            : isBachira
                              ? isHighlighted
                                ? '#3F3F46'
                                : '#27272A'
                              : isHighlighted
                                ? '#334155'
                                : '#1E293B';

              const avatarPos = polarToCartesian(cx, cy, 170, midAngle);
              const labelPos = polarToCartesian(cx, cy, 114, midAngle);

              const shortLabel =
                plushie.id === 'rin_sub20'
                  ? 'RIN U20'
                  : plushie.id === 'reo_sub20'
                    ? 'REO ✦'
                    : isMythic
                      ? 'YUKI ✦'
                      : isLegendary
                        ? 'RIN ★'
                        : isReoV
                          ? 'REO V'
                          : isBarou
                            ? 'BAROU'
                            : isEpic
                              ? 'NAGI'
                              : isCommon
                                ? 'WHITE'
                                : isKunigami
                                  ? 'KUNI'
                                  : isBachira
                                    ? 'BACHI'
                                    : 'ISAGI Z';

              return (
                <g
                  key={sector.index}
                  onMouseEnter={() => setHoveredSector(sector.index)}
                  onMouseLeave={() => setHoveredSector(null)}
                  className="cursor-pointer"
                >
                  <path
                    d={createSectorPath(cx, cy, outerRadius, startAngle, endAngle)}
                    fill={fillColor}
                    stroke="#0B1324"
                    strokeWidth="1.8"
                  />

                  {(isEpic || isLegendary || isMythic) && (
                    <path
                      d={createSectorPath(cx, cy, outerRadius - 3, startAngle + 0.7, endAngle - 0.7)}
                      fill="none"
                      stroke={isMythic ? '#E9D5FF' : isLegendary ? '#FDA4AF' : '#FDE68A'}
                      strokeOpacity="0.65"
                      strokeWidth="2"
                    />
                  )}

                  <g transform={`translate(${avatarPos.x}, ${avatarPos.y}) rotate(${midAngle})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r="15.5"
                      fill="#FFFFFF"
                      stroke={
                        isMythic
                          ? '#E9D5FF'
                          : isLegendary
                            ? '#FDA4AF'
                            : isEpic
                              ? '#FDE68A'
                              : isCommon
                                ? '#93C5FD'
                                : isKunigami
                                  ? '#FDBA74'
                                  : isBachira
                                    ? '#FDE047'
                                    : '#CBD5E1'
                      }
                      strokeWidth="2"
                    />
                    <image
                      href={plushie.imagePath}
                      x="-13"
                      y="-13"
                      width="26"
                      height="26"
                      clipPath="url(#sector-avatar-clip-20)"
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </g>

                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    fill={
                      isMythic
                        ? '#FAF5FF'
                        : isLegendary
                          ? '#FFF1F2'
                          : isEpic
                            ? '#FFFBEB'
                            : isCommon
                              ? '#DBEAFE'
                              : '#E2E8F0'
                    }
                    fontSize="8.5"
                    fontWeight="700"
                    fontFamily="Outfit, sans-serif"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}

            <circle cx={cx} cy={cy} r={outerRadius} fill="url(#wheel-sheen)" pointerEvents="none" />

            <circle cx={cx} cy={cy} r={outerRadius} fill="none" stroke="#334155" strokeWidth="7" />
            {displaySectors.map((sector) => {
              const pegPos = polarToCartesian(cx, cy, pegRadius, sector.index * sectorAngle);
              return (
                <g key={`peg-${sector.index}`} pointerEvents="none">
                  <circle cx={pegPos.x} cy={pegPos.y} r="4.5" fill="#0F172A" />
                  <circle cx={pegPos.x} cy={pegPos.y} r="3" fill="#FBBF24" />
                </g>
              );
            })}
          </svg>

          {/* Center Spin Hub Button */}
          <button
            type="button"
            onClick={handleSpin}
            disabled={!canSpin}
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full flex flex-col items-center justify-center border-4 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 ${
              canSpin
                ? isSupremos
                  ? 'bg-purple-600 hover:bg-purple-500 active:scale-95 text-white border-[#0B1324] shadow-[0_8px_24px_rgba(168,85,247,0.48)] focus-visible:ring-purple-400/60 cursor-pointer'
                  : 'bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 border-[#0B1324] shadow-[0_8px_24px_rgba(245,158,11,0.45)] focus-visible:ring-amber-400/60 cursor-pointer'
                : 'bg-slate-800 text-slate-400 border-[#0B1324] cursor-not-allowed'
            }`}
            aria-label={
              isSupremos
                ? `Girar Fichajes Supremos por ${spinCost} fichajes`
                : `Girar ruleta por ${spinCost} fichas`
            }
          >
            <span className="font-display text-base font-extrabold tracking-tight leading-none">
              {isSpinning ? '...' : 'GIRAR'}
            </span>
            <span className="font-mono text-[11px] font-bold tabular-nums mt-1 opacity-90">
              {spinCost} {costUnit}
            </span>
          </button>
        </div>
      </div>

      {/* Primary Action Button below wheel */}
      <div className="mt-6 flex flex-col items-center gap-2 w-full max-w-md">
        <button
          type="button"
          onClick={handleSpin}
          disabled={!canSpin}
          className={`w-full py-3.5 px-6 rounded-xl font-display text-base font-bold tracking-tight transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 ${
            canSpin
              ? isSupremos
                ? 'bg-purple-600 hover:bg-purple-500 active:scale-[0.99] text-white shadow-[0_10px_28px_rgba(168,85,247,0.32)] focus-visible:ring-purple-400 cursor-pointer'
                : 'bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 shadow-[0_10px_28px_rgba(245,158,11,0.28)] focus-visible:ring-amber-400 cursor-pointer'
              : 'bg-slate-800 text-slate-400 cursor-not-allowed border border-white/10'
          }`}
        >
          {isSpinning
            ? isSupremos
              ? 'Girando Fichajes Supremos...'
              : 'Girando la ruleta...'
            : currencyBalance >= spinCost
              ? isSupremos
                ? `Girar Fichajes Supremos (${spinCost} FS)`
                : `Girar ruleta (${spinCost} fichas)`
              : isSupremos
                ? `Necesitas ${spinCost} Fichajes Supremos (entrena con Épico+)`
                : `Necesitas ${spinCost} fichas para girar`}
        </button>

        <p className="text-xs text-slate-400 text-center">
          {isSupremos
            ? isLuckBoostActive
              ? 'Fichajes Supremos + Suerte (1 min): Épico 40% · Legendario 25% · Mítico 35%'
              : 'Solo Épicos a Míticos: Épico 50% · Legendario 20% · Mítico 30%'
            : isLuckBoostActive
              ? 'Suerte aumentada (1 min): Básico 24% · Común 8% · Épico 32% · Legendario 12% · Mítico 24%'
              : 'Básico 36% · Común 12% · Épico 32% · Legendario 8% · Mítico 12%'}
        </p>
      </div>
    </div>
  );
};
