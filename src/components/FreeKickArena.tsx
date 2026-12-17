import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  CornerUpLeft,
  CornerUpRight,
  Crosshair,
  Droplets,
  Eye,
  Flame,
  Gem,
  Lock,
  Puzzle,
  RotateCcw,
  Shield,
  Shuffle,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import {
  AIKU_DEFENDER,
  FREE_KICK_CORNER_BONUS,
  FREE_KICK_GOAL_REWARD,
  GAGAMARU_GOALKEEPER,
  PLUSHIES,
  PLUSHIE_LIST,
} from '../data/plushies';
import { PlushieId, Rarity, SavedProgress } from '../types/game';
import { soundEngine } from '../utils/sound';
import { PlushieImage } from './PlushieImage';

interface FreeKickArenaProps {
  progress: SavedProgress;
  selectedShooterId: PlushieId | null;
  onSelectShooter: (id: PlushieId) => void;
  onGoalScored: (coinsAwarded: number) => void;
  onShotAttempted: () => void;
  onGoToRoulette: () => void;
}

type ShotPhase =
  | 'AIMING'
  | 'FEINTING'
  | 'FIVE_STAGE'
  | 'MONSTER_TRANCE'
  | 'KING_FEINT'
  | 'SHOOTING'
  | 'RESULT';
type CurveDir = 'left' | 'right';

interface ShotResult {
  scored: boolean;
  message: string;
  coinsEarned: number;
  isCorner: boolean;
}

type CopiedSkill =
  | 'LUCK'
  | 'POWER_SHOT'
  | 'MONSTER_TRANCE'
  | 'FIVE_STAGE'
  | 'KING_FEINT'
  | 'HUNTER_EYE'
  | 'DESTROYER_EYE'
  | 'GYRO_INVERTED'
  | 'MODO_DESTROYER';

const ALL_COPIED_SKILLS: ReadonlyArray<CopiedSkill> = [
  'LUCK',
  'POWER_SHOT',
  'MONSTER_TRANCE',
  'FIVE_STAGE',
  'KING_FEINT',
  'HUNTER_EYE',
  'DESTROYER_EYE',
  'GYRO_INVERTED',
  'MODO_DESTROYER',
];

const BASIC_TO_EPIC_SKILLS: ReadonlyArray<CopiedSkill> = [
  'LUCK',
  'POWER_SHOT',
  'MONSTER_TRANCE',
  'FIVE_STAGE',
  'KING_FEINT',
  'HUNTER_EYE',
];

const COPIED_SKILL_LABELS: Record<CopiedSkill, string> = {
  LUCK: 'Pieza Luck (Isagi)',
  POWER_SHOT: 'Power Shot (Kunigami)',
  MONSTER_TRANCE: 'Monster Trance (Bachira)',
  FIVE_STAGE: 'Five Stage Volley (Nagi)',
  KING_FEINT: 'Finta del Rey (Barou)',
  HUNTER_EYE: 'Ojo de Cazador (Barou + Aiku)',
  DESTROYER_EYE: 'Ojo Destroyer (Rin)',
  GYRO_INVERTED: 'Gyro Shot Invertido (Yukimiya)',
  MODO_DESTROYER: 'Modo Destroyer (Rin Sub20)',
};

type FreeKickSkillKey =
  | 'luck'
  | 'powerShot'
  | 'nagiFeint'
  | 'fiveStage'
  | 'monsterTrance'
  | 'kingFeint'
  | 'hunterEye'
  | 'destroyerEye'
  | 'modoDestroyer'
  | 'gyroInverted'
  | 'reoCopy';

const SKILL_COOLDOWN_SHOTS: Record<FreeKickSkillKey, number> = {
  luck: 2,
  powerShot: 2,
  nagiFeint: 1,
  fiveStage: 3,
  monsterTrance: 3,
  kingFeint: 2,
  hunterEye: 3,
  destroyerEye: 2,
  modoDestroyer: 3,
  gyroInverted: 2,
  reoCopy: 2,
};

const GOAL_LEFT = 110;
const GOAL_RIGHT = 530;
const GOAL_TOP = 64;
const GOAL_BOTTOM = 212;

const BALL_START_X = 320;
const BALL_START_Y = 328;

const KING_DRIBBLE_BALL_X = 172;
const KING_DRIBBLE_BALL_Y = 300;

const KEEPER_HOME_X = 320;
const KEEPER_HOME_Y = 160;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

interface LuckPiecePos {
  x: number;
  y: number;
  cornerLabel: 'Ángulo Izquierdo' | 'Ángulo Derecho';
}

function generateLuckPiece(): LuckPiecePos {
  const isLeft = Math.random() < 0.5;
  const x = isLeft
    ? GOAL_LEFT + 30 + Math.random() * 34
    : GOAL_RIGHT - 64 + Math.random() * 34;
  const y = GOAL_TOP + 22 + Math.random() * 24;
  return {
    x: Math.round(x),
    y: Math.round(y),
    cornerLabel: isLeft ? 'Ángulo Izquierdo' : 'Ángulo Derecho',
  };
}

function evalQuadBezier(
  t: number,
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number
) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0x + 2 * mt * t * cx + t * t * p1x,
    y: mt * mt * p0y + 2 * mt * t * cy + t * t * p1y,
  };
}

function computePowerShotApparentTarget(
  targetX: number,
  targetY: number,
  dir: CurveDir
): { apparentX: number; apparentY: number } {
  let apparentX =
    dir === 'right'
      ? clamp(targetX - 150, GOAL_LEFT + 22, GOAL_RIGHT - 22)
      : clamp(targetX + 150, GOAL_LEFT + 22, GOAL_RIGHT - 22);

  // Guarantee a dramatic late break even near goalposts
  if (Math.abs(targetX - apparentX) < 85) {
    apparentX =
      dir === 'right'
        ? clamp(targetX + 145, GOAL_LEFT + 22, GOAL_RIGHT - 22)
        : clamp(targetX - 145, GOAL_LEFT + 22, GOAL_RIGHT - 22);
  }

  const apparentY = clamp(targetY + 20, GOAL_TOP + 24, GOAL_BOTTOM - 22);
  return { apparentX, apparentY };
}

function resolveYukimiyaShot(
  startX: number,
  startY: number,
  aimX: number,
  aimY: number,
  dir: CurveDir
): {
  realTargetX: number;
  realTargetY: number;
  cx: number;
  cy: number;
  inverted: boolean;
  invertedDirection: 'to-right' | 'to-left' | null;
} {
  // If aiming left, curve across to the right; if aiming right, curve across to the left!
  if (aimX < 312) {
    const realTargetX = clamp(GOAL_LEFT + GOAL_RIGHT - aimX, GOAL_LEFT + 20, GOAL_RIGHT - 20);
    const cx = clamp(aimX - 95, 45, 255);
    const cy = (startY + aimY) / 2 - 22;
    return {
      realTargetX,
      realTargetY: aimY,
      cx,
      cy,
      inverted: true,
      invertedDirection: 'to-right',
    };
  }

  if (aimX > 328) {
    const realTargetX = clamp(GOAL_LEFT + GOAL_RIGHT - aimX, GOAL_LEFT + 20, GOAL_RIGHT - 20);
    const cx = clamp(aimX + 95, 385, 595);
    const cy = (startY + aimY) / 2 - 22;
    return {
      realTargetX,
      realTargetY: aimY,
      cx,
      cy,
      inverted: true,
      invertedDirection: 'to-left',
    };
  }

  const midX = (startX + aimX) / 2;
  const midY = (startY + aimY) / 2;
  const bendOffset = dir === 'right' ? 145 : -145;
  return {
    realTargetX: aimX,
    realTargetY: aimY,
    cx: midX + bendOffset,
    cy: midY + 10,
    inverted: false,
    invertedDirection: null,
  };
}

export const FreeKickArena: React.FC<FreeKickArenaProps> = ({
  progress,
  selectedShooterId,
  onSelectShooter,
  onGoalScored,
  onShotAttempted,
  onGoToRoulette,
}) => {
  const unlockedList = PLUSHIE_LIST.filter(
    (p) => (progress.collection[p.id]?.totalObtained ?? 0) > 0
  );

  const resolvedShooterId =
    selectedShooterId && (progress.collection[selectedShooterId]?.totalObtained ?? 0) > 0
      ? selectedShooterId
      : unlockedList[0]?.id ?? null;

  const shooter = resolvedShooterId ? PLUSHIES[resolvedShooterId] : null;

  const [aim, setAim] = useState<{ x: number; y: number }>({ x: 465, y: 102 });
  const [curveDir, setCurveDir] = useState<CurveDir>('right');
  const [phase, setPhase] = useState<ShotPhase>('AIMING');
  const [ballOrigin, setBallOrigin] = useState<{ x: number; y: number }>({
    x: BALL_START_X,
    y: BALL_START_Y,
  });
  const [ballPos, setBallPos] = useState<{ x: number; y: number; scale: number; rot: number }>({
    x: BALL_START_X,
    y: BALL_START_Y,
    scale: 1,
    rot: 0,
  });
  const [keeperPos, setKeeperPos] = useState<{ x: number; y: number; tilt: number }>({
    x: KEEPER_HOME_X,
    y: KEEPER_HOME_Y,
    tilt: 0,
  });
  const [feintBaitSide, setFeintBaitSide] = useState<'left' | 'right' | null>(null);
  const [fiveStageStep, setFiveStageStep] = useState<number>(0);
  const [fiveStageReady, setFiveStageReady] = useState<boolean>(false);
  const [monsterTranceReady, setMonsterTranceReady] = useState<boolean>(false);
  const [kingFeintReady, setKingFeintReady] = useState<boolean>(false);
  const [kingFakeShotFlash, setKingFakeShotFlash] = useState<boolean>(false);
  const [hunterEyeActive, setHunterEyeActive] = useState<boolean>(false);
  const [hunterTargetAngle, setHunterTargetAngle] = useState<{
    x: number;
    y: number;
    cornerLabel: string;
  } | null>(null);
  const [destroyerEyeActive, setDestroyerEyeActive] = useState<boolean>(false);
  const [modoDestroyerActive, setModoDestroyerActive] = useState<boolean>(false);
  const [powerShotActive, setPowerShotActive] = useState<boolean>(false);
  const [copiedSkill, setCopiedSkill] = useState<CopiedSkill | null>(null);
  const [keeperConfused, setKeeperConfused] = useState<boolean>(false);
  const [luckPiece, setLuckPiece] = useState<LuckPiecePos>(() => generateLuckPiece());
  const [shooterOffset, setShooterOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [shotResult, setShotResult] = useState<ShotResult | null>(null);
  const [sparkTrail, setSparkTrail] = useState<Array<{ x: number; y: number; r: number }>>([]);
  const [cooldownsByShooter, setCooldownsByShooter] = useState<
    Partial<Record<PlushieId, Partial<Record<FreeKickSkillKey, number>>>>
  >({});

  const getSkillCd = (key: FreeKickSkillKey): number =>
    (resolvedShooterId ? cooldownsByShooter[resolvedShooterId]?.[key] : 0) ?? 0;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const animRef = useRef<number | null>(null);
  const feintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      if (feintTimerRef.current !== null) window.clearTimeout(feintTimerRef.current);
    };
  }, []);

  useEffect(() => {
    resetShot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedShooterId]);

  const resetShot = () => {
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    if (feintTimerRef.current !== null) {
      window.clearTimeout(feintTimerRef.current);
      feintTimerRef.current = null;
    }
    setPhase('AIMING');
    setBallOrigin({ x: BALL_START_X, y: BALL_START_Y });
    setBallPos({ x: BALL_START_X, y: BALL_START_Y, scale: 1, rot: 0 });
    setKeeperPos({ x: KEEPER_HOME_X, y: KEEPER_HOME_Y, tilt: 0 });
    setFeintBaitSide(null);
    setFiveStageStep(0);
    setFiveStageReady(false);
    setMonsterTranceReady(false);
    setKingFeintReady(false);
    setKingFakeShotFlash(false);
    setHunterEyeActive(false);
    setHunterTargetAngle(null);
    setDestroyerEyeActive(false);
    setModoDestroyerActive(false);
    setPowerShotActive(false);
    setCopiedSkill(null);
    setKeeperConfused(false);
    setLuckPiece(generateLuckPiece());
    setShooterOffset({ x: 0, y: 0 });
    setSparkTrail([]);
    setShotResult(null);
  };

  type RinCurveMode = 'standard' | 'sub20' | 'eye' | 'modo_destroyer';

  const getCurveControlPoint = (
    startX: number,
    startY: number,
    targetX: number,
    targetY: number,
    dir: CurveDir,
    curveMode: RinCurveMode = 'standard'
  ) => {
    const midX = (startX + targetX) / 2;
    const midY = (startY + targetY) / 2;
    const magnitude =
      curveMode === 'modo_destroyer'
        ? 335
        : curveMode === 'eye'
          ? 255
          : curveMode === 'sub20'
            ? 205
            : 135;
    const bendOffset = dir === 'right' ? magnitude : -magnitude;
    const cyShift =
      curveMode === 'modo_destroyer'
        ? -48
        : curveMode === 'eye'
          ? -26
          : curveMode === 'sub20'
            ? -14
            : 12;
    return {
      cx: midX + bendOffset,
      cy: midY + cyShift,
    };
  };

  const luckCd = getSkillCd('luck');
  const powerShotCd = getSkillCd('powerShot');
  const nagiFeintCd = getSkillCd('nagiFeint');
  const fiveStageCd = getSkillCd('fiveStage');
  const monsterTranceCd = getSkillCd('monsterTrance');
  const kingFeintCd = getSkillCd('kingFeint');
  const hunterEyeCd = getSkillCd('hunterEye');
  const destroyerEyeCd = getSkillCd('destroyerEye');
  const modoDestroyerCd = getSkillCd('modoDestroyer');
  const gyroInvertedCd = getSkillCd('gyroInverted');
  const reoCopyCd = getSkillCd('reoCopy');

  const isReoSub20Copycat = shooter?.kickStyle === 'COPYCAT';
  const isReoTeamVCopycat = shooter?.kickStyle === 'IMPERFECT_COPYCAT';
  const isReoCopycat = isReoSub20Copycat || isReoTeamVCopycat;
  const isIsagiActive =
    (shooter?.kickStyle === 'STRAIGHT' && luckCd === 0) ||
    (isReoCopycat && copiedSkill === 'LUCK');
  const isIsagiShooter = shooter?.kickStyle === 'STRAIGHT';
  const isKunigamiActive =
    shooter?.kickStyle === 'POWER_SHOT' || (isReoCopycat && copiedSkill === 'POWER_SHOT');
  const isRinSub20Active =
    shooter?.kickStyle === 'DESTROYER_CURVE' ||
    (isReoCopycat && copiedSkill === 'MODO_DESTROYER');
  const isRinActive =
    shooter?.kickStyle === 'CURVE' ||
    isRinSub20Active ||
    (isReoCopycat && copiedSkill === 'DESTROYER_EYE');
  const isYukimiyaShooter = shooter?.kickStyle === 'INVERTED_CURVE';
  const isYukimiyaActive =
    (isYukimiyaShooter && gyroInvertedCd === 0) ||
    (isReoCopycat && copiedSkill === 'GYRO_INVERTED');
  const isNagiActive =
    shooter?.kickStyle === 'FEINT' || (isReoCopycat && copiedSkill === 'FIVE_STAGE');
  const isBachiraActive =
    shooter?.kickStyle === 'AGILE' || (isReoCopycat && copiedSkill === 'MONSTER_TRANCE');
  const isBarouActiveFlag =
    shooter?.kickStyle === 'KING_SHOT' ||
    shooter?.kickStyle === 'SANRIO_KING_SHOT' ||
    (isReoCopycat && (copiedSkill === 'KING_FEINT' || copiedSkill === 'HUNTER_EYE'));
  const isLuckAimed =
    isIsagiActive && Math.hypot(aim.x - luckPiece.x, aim.y - luckPiece.y) <= 34;

  const yukimiyaPreview = isYukimiyaActive
    ? resolveYukimiyaShot(ballOrigin.x, ballOrigin.y, aim.x, aim.y, curveDir)
    : null;

  const usesCurveNow =
    isRinActive ||
    isYukimiyaShooter ||
    isYukimiyaActive ||
    (isBarouActiveFlag && (kingFeintReady || hunterEyeActive));

  const previewCurveMode: RinCurveMode =
    isRinSub20Active && modoDestroyerActive
      ? 'modo_destroyer'
      : isRinActive && destroyerEyeActive
        ? 'eye'
        : isRinSub20Active
          ? 'sub20'
          : 'standard';

  const buildPreviewPath = (): string => {
    if (!shooter) return '';
    if (isYukimiyaActive && yukimiyaPreview) {
      return `M ${ballOrigin.x} ${ballOrigin.y} Q ${yukimiyaPreview.cx} ${yukimiyaPreview.cy} ${yukimiyaPreview.realTargetX} ${yukimiyaPreview.realTargetY}`;
    }
    if (usesCurveNow) {
      const { cx, cy } = getCurveControlPoint(
        ballOrigin.x,
        ballOrigin.y,
        aim.x,
        aim.y,
        curveDir,
        previewCurveMode
      );
      return `M ${ballOrigin.x} ${ballOrigin.y} Q ${cx} ${cy} ${aim.x} ${aim.y}`;
    }
    if (isKunigamiActive && powerShotActive) {
      const { apparentX, apparentY } = computePowerShotApparentTarget(aim.x, aim.y, curveDir);
      const splitT = 0.42;
      const sx = ballOrigin.x + (apparentX - ballOrigin.x) * splitT;
      const sy = ballOrigin.y + (apparentY - ballOrigin.y) * splitT;
      const sideSign = aim.x >= apparentX ? 1 : -1;
      const ctrlX = (sx + aim.x) / 2 + sideSign * 65;
      const ctrlY = (sy + aim.y) / 2 - 22;
      return `M ${ballOrigin.x} ${ballOrigin.y} L ${sx} ${sy} Q ${ctrlX} ${ctrlY} ${aim.x} ${aim.y}`;
    }
    return `M ${ballOrigin.x} ${ballOrigin.y} L ${aim.x} ${aim.y}`;
  };

  const clientToSvgAim = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const sx = ((clientX - rect.left) / rect.width) * 640;
    const sy = ((clientY - rect.top) / rect.height) * 380;
    return {
      x: clamp(sx, GOAL_LEFT + 14, GOAL_RIGHT - 14),
      y: clamp(sy, GOAL_TOP + 14, GOAL_BOTTOM - 12),
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (phase !== 'AIMING') return;
    if (e.pointerType === 'mouse') {
      const pt = clientToSvgAim(e.clientX, e.clientY);
      if (pt) setAim(pt);
    }
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!shooter || phase !== 'AIMING') return;
    const pt = clientToSvgAim(e.clientX, e.clientY);
    if (!pt) return;
    setAim(pt);
    fireShot(pt.x, pt.y);
  };

  // Nagi's interactive Feint ("Amagar")
  const handleNagiFeint = () => {
    if (!shooter || !isNagiActive || phase !== 'AIMING' || nagiFeintCd > 0) return;

    soundEngine.playFeint();
    const baitSide: 'left' | 'right' = aim.x >= 320 ? 'left' : 'right';
    setFeintBaitSide(baitSide);
    setShooterOffset({ x: baitSide === 'left' ? -14 : 14, y: -4 });
    setKeeperPos({
      x: baitSide === 'left' ? 235 : 405,
      y: KEEPER_HOME_Y + 4,
      tilt: baitSide === 'left' ? -16 : 16,
    });

    if (feintTimerRef.current !== null) window.clearTimeout(feintTimerRef.current);
    feintTimerRef.current = window.setTimeout(() => {
      setShooterOffset({ x: 0, y: 0 });
    }, 280);
  };

  // Nagi's "Five Stage Volley": 4 chained feints -> 5th stage unlocks the volley shot!
  const handleFiveStageVolley = (forceStart = false) => {
    if (
      !shooter ||
      (!isNagiActive && !forceStart) ||
      phase !== 'AIMING' ||
      fiveStageReady ||
      (!forceStart && fiveStageCd > 0)
    ) {
      return;
    }

    if (feintTimerRef.current !== null) {
      window.clearTimeout(feintTimerRef.current);
      feintTimerRef.current = null;
    }

    setPhase('FIVE_STAGE');
    setFiveStageStep(1);
    setFiveStageReady(false);

    const feintMoves = [
      { ox: -22, oy: -12, bx: BALL_START_X - 18, by: BALL_START_Y - 26, kx: 245, tilt: -18 },
      { ox: 22, oy: -22, bx: BALL_START_X + 20, by: BALL_START_Y - 38, kx: 395, tilt: 18 },
      { ox: -26, oy: -28, bx: BALL_START_X - 24, by: BALL_START_Y - 48, kx: 225, tilt: -24 },
      { ox: 24, oy: -34, bx: BALL_START_X + 18, by: BALL_START_Y - 56, kx: 412, tilt: 26 },
    ];

    const runStage = (idx: number) => {
      const m = feintMoves[idx];
      soundEngine.playFeint();
      setFiveStageStep(idx + 1);
      setFeintBaitSide(idx % 2 === 0 ? 'left' : 'right');
      setShooterOffset({ x: m.ox, y: m.oy });
      setBallOrigin({ x: m.bx, y: m.by });
      setBallPos({ x: m.bx, y: m.by, scale: 1.06, rot: (idx + 1) * 180 });
      setKeeperPos({ x: m.kx, y: KEEPER_HOME_Y + 6, tilt: m.tilt });
      setSparkTrail((prev) => [
        ...prev.slice(-10),
        { x: m.bx, y: m.by, r: 4.5 },
        { x: m.bx + (idx % 2 === 0 ? -12 : 12), y: m.by - 8, r: 3.5 },
      ]);

      feintTimerRef.current = window.setTimeout(() => {
        if (idx + 1 < feintMoves.length) {
          runStage(idx + 1);
        } else {
          // 5th stage reached: Nagi holds the suspended volley and lets the player shoot!
          setShooterOffset({ x: 0, y: -22 });
          setBallOrigin({ x: BALL_START_X, y: BALL_START_Y - 32 });
          setBallPos({ x: BALL_START_X, y: BALL_START_Y - 32, scale: 1.08, rot: 720 });
          setFiveStageReady(true);
          setPhase('AIMING');
        }
      }, 310);
    };

    runStage(0);
  };

  // Bachira's "Monster Trance": Gagamaru rushes out and Bachira dribbles right past him for an open goal!
  const handleMonsterTrance = (forceStart = false) => {
    if (
      !shooter ||
      (!isBachiraActive && !forceStart) ||
      phase !== 'AIMING' ||
      monsterTranceReady ||
      (!forceStart && monsterTranceCd > 0)
    ) {
      return;
    }

    setPhase('MONSTER_TRANCE');
    soundEngine.playFeint();

    const startTime = performance.now();
    const tranceDuration = 700;
    const dribbleEndX = aim.x < 320 ? 236 : 408;
    const dribbleEndY = 224;
    const keeperChargeX = aim.x < 320 ? 355 : 285;
    const keeperChargeY = 256;

    const stepTrance = (now: number) => {
      const t = Math.min((now - startTime) / tranceDuration, 1);
      const eased = 1 - Math.pow(1 - t, 2.4);

      // Gagamaru charges out toward the penalty arc
      const kx = KEEPER_HOME_X + (keeperChargeX - KEEPER_HOME_X) * eased;
      const ky = KEEPER_HOME_Y + (keeperChargeY - KEEPER_HOME_Y) * eased;
      const ktilt = (aim.x < 320 ? 24 : -24) * eased;
      setKeeperPos({ x: kx, y: ky, tilt: ktilt });

      // Bachira + ball weave around rushing Gagamaru
      const curveSwing = Math.sin(t * Math.PI) * (aim.x < 320 ? -56 : 56);
      const bx = BALL_START_X + (dribbleEndX - BALL_START_X) * eased + curveSwing;
      const by = BALL_START_Y + (dribbleEndY - BALL_START_Y) * eased;

      setBallOrigin({ x: bx, y: by });
      setBallPos({ x: bx, y: by, scale: 1, rot: eased * 540 });

      if (Math.random() < 0.78) {
        setSparkTrail((prev) => [
          ...prev.slice(-12),
          {
            x: bx + (Math.random() * 20 - 10),
            y: by + (Math.random() * 18 - 9),
            r: 2.5 + Math.random() * 3,
          },
        ]);
      }

      if (t < 1) {
        animRef.current = requestAnimationFrame(stepTrance);
      } else {
        animRef.current = null;
        soundEngine.playFeint();
        setBallOrigin({ x: dribbleEndX, y: dribbleEndY });
        setBallPos({ x: dribbleEndX, y: dribbleEndY, scale: 1, rot: 0 });
        setKeeperPos({ x: keeperChargeX, y: keeperChargeY, tilt: aim.x < 320 ? 24 : -24 });
        setMonsterTranceReady(true);
        setPhase('AIMING');
      }
    };

    animRef.current = requestAnimationFrame(stepTrance);
  };

  // Barou's "Finta del Rey": fake shot -> sharp dribble to the left -> distracts Gagamaru -> unlocks curved shot!
  const handleKingFeint = (forceStart = false) => {
    if (
      !shooter ||
      (!isBarouActiveFlag && !forceStart) ||
      phase !== 'AIMING' ||
      kingFeintReady ||
      (!forceStart && kingFeintCd > 0)
    ) {
      return;
    }

    setPhase('KING_FEINT');
    setKingFakeShotFlash(true);
    soundEngine.playFeint();

    // Brief wind-up fake shot telegraph, then dribble cleanly to the left side
    feintTimerRef.current = window.setTimeout(() => {
      setKingFakeShotFlash(false);
      soundEngine.playKick(false);
      const startTime = performance.now();
      const dribbleDuration = 520;

      const stepDribble = (now: number) => {
        const t = Math.min((now - startTime) / dribbleDuration, 1);
        const eased = 1 - Math.pow(1 - t, 3);

        const bx = BALL_START_X + (KING_DRIBBLE_BALL_X - BALL_START_X) * eased;
        const by = BALL_START_Y + (KING_DRIBBLE_BALL_Y - BALL_START_Y) * eased;

        setBallOrigin({ x: bx, y: by });
        setBallPos({ x: bx, y: by, scale: 1, rot: -eased * 420 });

        // Gagamaru is distracted toward the left side!
        const kx = KEEPER_HOME_X + (195 - KEEPER_HOME_X) * eased;
        setKeeperPos({
          x: kx,
          y: KEEPER_HOME_Y + 6 * eased,
          tilt: -22 * eased,
        });

        // Red spark trail during the dribble
        if (Math.random() < 0.7) {
          setSparkTrail((prev) => [
            ...prev.slice(-10),
            {
              x: bx + (Math.random() * 24 - 12),
              y: by + (Math.random() * 18 - 9),
              r: 2.5 + Math.random() * 3,
            },
          ]);
        }

        if (t < 1) {
          animRef.current = requestAnimationFrame(stepDribble);
        } else {
          animRef.current = null;
          setBallOrigin({ x: KING_DRIBBLE_BALL_X, y: KING_DRIBBLE_BALL_Y });
          setBallPos({
            x: KING_DRIBBLE_BALL_X,
            y: KING_DRIBBLE_BALL_Y,
            scale: 1,
            rot: 0,
          });
          setCurveDir('right'); // Default curve bends around distracted Gagamaru into the open right side!
          setAim({ x: 468, y: 98 });
          setKingFeintReady(true);
          setPhase('AIMING');
        }
      };

      animRef.current = requestAnimationFrame(stepDribble);
    }, 220);
  };

  // Barou's "Ojo de Cazador": places Aiku to screen Gagamaru's vision & shows a precise curved angle
  const handleHunterEye = (forceStart = false) => {
    if (
      !shooter ||
      (!isBarouActiveFlag && !forceStart) ||
      phase !== 'AIMING' ||
      hunterEyeActive ||
      (!forceStart && hunterEyeCd > 0)
    ) {
      return;
    }

    soundEngine.playFeint();
    const goRight = keeperPos.x < 280 ? true : Math.random() < 0.5;
    const preciseTarget = goRight
      ? { x: 492, y: 84, cornerLabel: 'Ángulo Superior Derecho' }
      : { x: 148, y: 84, cornerLabel: 'Ángulo Superior Izquierdo' };

    setHunterEyeActive(true);
    setHunterTargetAngle(preciseTarget);
    setCurveDir(goRight ? 'right' : 'left');
    setAim({ x: preciseTarget.x, y: preciseTarget.y });
  };

  // Reo's "Copiar": Sub20 copies any skill; Team V only copies Básico–Épico imperfectly!
  const handleCopySkill = () => {
    if (
      !shooter ||
      !isReoCopycat ||
      phase !== 'AIMING' ||
      copiedSkill !== null ||
      reoCopyCd > 0
    ) {
      return;
    }

    const pool = isReoTeamVCopycat ? BASIC_TO_EPIC_SKILLS : ALL_COPIED_SKILLS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setCopiedSkill(picked);

    if (picked === 'LUCK') {
      soundEngine.playFeint();
      setLuckPiece(generateLuckPiece());
    } else if (picked === 'POWER_SHOT') {
      soundEngine.playFeint();
      setPowerShotActive(true);
    } else if (picked === 'DESTROYER_EYE') {
      soundEngine.playFeint();
      setDestroyerEyeActive(true);
    } else if (picked === 'MODO_DESTROYER') {
      soundEngine.playFeint();
      setModoDestroyerActive(true);
    } else if (picked === 'GYRO_INVERTED') {
      soundEngine.playFeint();
    } else if (picked === 'MONSTER_TRANCE') {
      handleMonsterTrance(true);
    } else if (picked === 'FIVE_STAGE') {
      handleFiveStageVolley(true);
    } else if (picked === 'KING_FEINT') {
      handleKingFeint(true);
    } else if (picked === 'HUNTER_EYE') {
      handleHunterEye(true);
    }
  };

  const fireShot = (targetX: number, targetY: number) => {
    if (!shooter || phase !== 'AIMING') return;

    onShotAttempted();
    setShotResult(null);

    // If Reo shoots before pressing "Copiar", automatically copy ONLY if Copiar is off cooldown!
    const copyPool = isReoTeamVCopycat ? BASIC_TO_EPIC_SKILLS : ALL_COPIED_SKILLS;
    const effectiveCopiedSkill: CopiedSkill | null = isReoCopycat
      ? copiedSkill ??
        (reoCopyCd === 0 ? copyPool[Math.floor(Math.random() * copyPool.length)] : null)
      : null;

    if (isReoCopycat && copiedSkill === null && effectiveCopiedSkill) {
      setCopiedSkill(effectiveCopiedSkill);
    }

    const isKunigamiPower =
      shooter.kickStyle === 'POWER_SHOT' || effectiveCopiedSkill === 'POWER_SHOT';
    const isPowerShotAbility =
      (isKunigamiPower && powerShotActive) || effectiveCopiedSkill === 'POWER_SHOT';
    const isBarouSanrioShot = shooter.kickStyle === 'SANRIO_KING_SHOT';
    const isKingShot =
      shooter.kickStyle === 'KING_SHOT' ||
      isBarouSanrioShot ||
      effectiveCopiedSkill === 'KING_FEINT' ||
      effectiveCopiedSkill === 'HUNTER_EYE';
    const isHunterEye =
      (isKingShot && hunterEyeActive) || effectiveCopiedSkill === 'HUNTER_EYE';
    const isRinSub20Shot =
      shooter.kickStyle === 'DESTROYER_CURVE' || effectiveCopiedSkill === 'MODO_DESTROYER';
    const isModoDestroyerShot =
      (isRinSub20Shot && modoDestroyerActive) || effectiveCopiedSkill === 'MODO_DESTROYER';
    const isRinCurve =
      shooter.kickStyle === 'CURVE' ||
      isRinSub20Shot ||
      effectiveCopiedSkill === 'DESTROYER_EYE';
    const isDestroyerCurve =
      ((isRinCurve && destroyerEyeActive) || effectiveCopiedSkill === 'DESTROYER_EYE') &&
      !isModoDestroyerShot;
    const isInvertedCurve =
      (shooter.kickStyle === 'INVERTED_CURVE' && gyroInvertedCd === 0) ||
      effectiveCopiedSkill === 'GYRO_INVERTED';
    const isCurve =
      isRinCurve ||
      isInvertedCurve ||
      shooter.kickStyle === 'INVERTED_CURVE' ||
      (isKingShot && (kingFeintReady || hunterEyeActive || effectiveCopiedSkill === 'KING_FEINT' || effectiveCopiedSkill === 'HUNTER_EYE'));
    const isFeint =
      shooter.kickStyle === 'FEINT' || effectiveCopiedSkill === 'FIVE_STAGE';
    const isFiveStageShot =
      (isFeint && fiveStageReady) || (effectiveCopiedSkill === 'FIVE_STAGE' && copiedSkill === null);
    const isAgile =
      shooter.kickStyle === 'AGILE' || effectiveCopiedSkill === 'MONSTER_TRANCE';
    const isMonsterTranceShot =
      (isAgile && monsterTranceReady) ||
      (effectiveCopiedSkill === 'MONSTER_TRANCE' && copiedSkill === null);
    const isLuckShot =
      (shooter.kickStyle === 'STRAIGHT' &&
        luckCd === 0 &&
        Math.hypot(targetX - luckPiece.x, targetY - luckPiece.y) <= 34) ||
      (effectiveCopiedSkill === 'LUCK' &&
        (Math.hypot(targetX - luckPiece.x, targetY - luckPiece.y) <= 34 || copiedSkill === null));

    // Track used abilities to apply non-spammable cooldowns after this shot
    const usedCooldownKeys: FreeKickSkillKey[] = [];
    if (shooter.kickStyle === 'STRAIGHT' && isLuckShot) usedCooldownKeys.push('luck');
    if (shooter.kickStyle === 'POWER_SHOT' && isPowerShotAbility) usedCooldownKeys.push('powerShot');
    if (shooter.kickStyle === 'FEINT' && feintBaitSide !== null && !isFiveStageShot) {
      usedCooldownKeys.push('nagiFeint');
    }
    if (shooter.kickStyle === 'FEINT' && isFiveStageShot) usedCooldownKeys.push('fiveStage');
    if (shooter.kickStyle === 'AGILE' && isMonsterTranceShot) {
      usedCooldownKeys.push('monsterTrance');
    }
    if (isKingShot && !isReoCopycat && kingFeintReady) usedCooldownKeys.push('kingFeint');
    if (isKingShot && !isReoCopycat && isHunterEye) usedCooldownKeys.push('hunterEye');
    if (isRinCurve && !isReoCopycat && isDestroyerCurve) usedCooldownKeys.push('destroyerEye');
    if (isRinSub20Shot && !isReoCopycat && isModoDestroyerShot) {
      usedCooldownKeys.push('modoDestroyer');
    }
    if (shooter.kickStyle === 'INVERTED_CURVE' && gyroInvertedCd === 0) {
      usedCooldownKeys.push('gyroInverted');
    }
    if (isReoCopycat && effectiveCopiedSkill !== null) {
      usedCooldownKeys.push('reoCopy');
    }

    setCooldownsByShooter((prev) => {
      const current = prev[shooter.id] ?? {};
      const next: Partial<Record<FreeKickSkillKey, number>> = {};
      (Object.keys(current) as FreeKickSkillKey[]).forEach((k) => {
        const val = current[k] ?? 0;
        if (val > 1) next[k] = val - 1;
      });
      usedCooldownKeys.forEach((k) => {
        next[k] = SKILL_COOLDOWN_SHOTS[k];
      });
      return {
        ...prev,
        [shooter.id]: next,
      };
    });

    // Gagamaru can get confused occasionally (~24% chance)
    const confusedNow = Math.random() < 0.24;
    setKeeperConfused(confusedNow);

    const startX = ballOrigin.x;
    const startY = ballOrigin.y;

    const yukimiyaPlan = isInvertedCurve
      ? resolveYukimiyaShot(startX, startY, targetX, targetY, curveDir)
      : null;

    const imperfectScatterX = isReoTeamVCopycat ? Math.round(Math.random() * 52 - 26) : 0;
    const imperfectScatterY = isReoTeamVCopycat ? Math.round(Math.random() * 28 - 14) : 0;

    const effectiveTargetX = clamp(
      (yukimiyaPlan ? yukimiyaPlan.realTargetX : targetX) + imperfectScatterX,
      GOAL_LEFT + 14,
      GOAL_RIGHT - 14
    );
    const effectiveTargetY = clamp(
      (yukimiyaPlan ? yukimiyaPlan.realTargetY : targetY) + imperfectScatterY,
      GOAL_TOP + 14,
      GOAL_BOTTOM - 12
    );

    const shotCurveMode: RinCurveMode = isModoDestroyerShot
      ? 'modo_destroyer'
      : isDestroyerCurve
        ? 'eye'
        : isRinSub20Shot
          ? 'sub20'
          : 'standard';

    const { cx, cy } = yukimiyaPlan
      ? { cx: yukimiyaPlan.cx, cy: yukimiyaPlan.cy }
      : getCurveControlPoint(
          startX,
          startY,
          effectiveTargetX,
          effectiveTargetY,
          curveDir,
          shotCurveMode
        );
    const { apparentX, apparentY } = computePowerShotApparentTarget(
      effectiveTargetX,
      effectiveTargetY,
      curveDir
    );

    // Determine Gagamaru's dive target
    const keeperStartX = keeperPos.x;
    const keeperStartY = keeperPos.y;
    let keeperTargetX = KEEPER_HOME_X;
    let keeperTargetY = clamp(effectiveTargetY + 10, GOAL_TOP + 34, GOAL_BOTTOM - 22);

    if (isMonsterTranceShot) {
      // Gagamaru already rushed out and was dribbled past — he scrambles backward too late
      keeperTargetX = clamp(keeperStartX + (effectiveTargetX - keeperStartX) * 0.22, 220, 420);
      keeperTargetY = clamp(keeperStartY - 12, GOAL_TOP + 60, 250);
    } else if (yukimiyaPlan?.inverted) {
      // Gagamaru is fooled by the initial aim side and dives toward targetX while the ball whips to the opposite side!
      keeperTargetX = clamp(targetX + (Math.random() * 28 - 14), 145, 495);
    } else if (isFiveStageShot) {
      // Completely off-balance from Nagi's 4 consecutive feints
      const baitCenter = feintBaitSide === 'left' ? 210 : 430;
      keeperTargetX = clamp(
        baitCenter * 0.65 + effectiveTargetX * 0.35 + (Math.random() * 30 - 15),
        145,
        495
      );
    } else if (confusedNow && !isPowerShotAbility && !isHunterEye && !isLuckShot) {
      // Gagamaru misreads completely and dives the wrong way!
      const wrongShift = effectiveTargetX >= 320 ? -130 : 130;
      keeperTargetX = clamp(
        effectiveTargetX + wrongShift + (Math.random() * 40 - 20),
        145,
        495
      );
    } else if (isPowerShotAbility) {
      // Gagamaru sees the initial straight trajectory and dives toward the apparent straight target!
      keeperTargetX = clamp(apparentX + (Math.random() * 28 - 14), 145, 495);
      keeperTargetY = clamp(apparentY + 6, GOAL_TOP + 34, GOAL_BOTTOM - 22);
    } else if (isHunterEye) {
      // Aiku blocks Gagamaru's vision so Gagamaru guesses toward center/Aiku
      keeperTargetX = clamp(KEEPER_HOME_X + (Math.random() * 56 - 28), 235, 405);
    } else if (isLuckShot) {
      const wrongSideShift = effectiveTargetX < 320 ? 115 : -115;
      keeperTargetX = clamp(
        KEEPER_HOME_X + wrongSideShift * 0.45 + (Math.random() * 36 - 18),
        160,
        480
      );
    } else if (isKingShot && kingFeintReady) {
      keeperTargetX = clamp(
        195 * 0.62 + effectiveTargetX * 0.38 + (Math.random() * 28 - 14),
        145,
        485
      );
    } else if (isFeint && feintBaitSide) {
      const baitCenter = feintBaitSide === 'left' ? 225 : 415;
      keeperTargetX = clamp(
        (baitCenter + effectiveTargetX) / 2 + (Math.random() * 34 - 17),
        155,
        485
      );
    } else if (isModoDestroyerShot) {
      // Sweeping wide Modo Destroyer curve tricks Gagamaru into diving far outside the post
      const falseReadX = clamp(cx, 125, 515);
      keeperTargetX = clamp(falseReadX * 0.85 + effectiveTargetX * 0.15, 130, 510);
    } else if (isDestroyerCurve || isRinSub20Shot) {
      const falseReadX = clamp(cx + (Math.random() * 36 - 18), 145, 495);
      keeperTargetX = clamp(falseReadX * 0.78 + effectiveTargetX * 0.22, 145, 495);
    } else if (isCurve) {
      const falseReadX = clamp(cx + (Math.random() * 44 - 22), 160, 480);
      keeperTargetX = clamp(falseReadX * 0.65 + effectiveTargetX * 0.35, 155, 485);
    } else if (isKunigamiPower) {
      const readError = Math.random() * 94 - 47;
      keeperTargetX = clamp(effectiveTargetX + readError, 150, 490);
    } else if (isKingShot) {
      const readError = Math.random() * 100 - 50;
      keeperTargetX = clamp(effectiveTargetX + readError, 150, 490);
    } else if (isAgile) {
      const readError = Math.random() * 96 - 48;
      keeperTargetX = clamp(effectiveTargetX + readError, 150, 490);
    } else {
      const readError = Math.random() * 110 - 55;
      keeperTargetX = clamp(effectiveTargetX + readError, 150, 490);
    }

    const startShotAnimation = () => {
      setPhase('SHOOTING');
      soundEngine.playKick(
        isKunigamiPower ||
          isKingShot ||
          isLuckShot ||
          isDestroyerCurve ||
          isModoDestroyerShot ||
          isRinSub20Shot ||
          isFiveStageShot ||
          isInvertedCurve
      );
      setShooterOffset({ x: 8, y: -12 });

      // Global shot speed boost across all players (0.76x flight duration)
      const baseDuration = isLuckShot
        ? 280
        : isFiveStageShot
          ? 360
          : isMonsterTranceShot
            ? 380
            : isPowerShotAbility
              ? 540
              : isKunigamiPower
                ? 380
                : isModoDestroyerShot
                  ? 535
                  : isInvertedCurve
                    ? 620
                    : isDestroyerCurve || isRinSub20Shot
                      ? 575
                      : isBarouSanrioShot
                        ? 485
                        : isKingShot
                          ? 540
                          : isCurve
                            ? 680
                            : isAgile
                              ? 560
                              : 520;
      const duration = Math.round(baseDuration * 0.76 * (isReoTeamVCopycat ? 1.16 : 1));
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / duration, 1);
        const easedBall =
          isKunigamiPower && !isPowerShotAbility
            ? 1 - Math.pow(1 - t, 1.15)
            : isLuckShot || isFiveStageShot || isMonsterTranceShot
              ? t
              : isModoDestroyerShot || isDestroyerCurve || isInvertedCurve || isRinSub20Shot
                ? 1 - Math.pow(1 - t, 1.55)
                : 1 - Math.pow(1 - t, 1.35);

        let bx = startX + (effectiveTargetX - startX) * easedBall;
        let by = startY + (effectiveTargetY - startY) * easedBall;

        if (isPowerShotAbility) {
          const splitT = 0.42;
          const straightX = startX + (apparentX - startX) * easedBall;
          const straightY = startY + (apparentY - startY) * easedBall;
          if (easedBall <= splitT) {
            bx = straightX;
            by = straightY;
          } else {
            const u = (easedBall - splitT) / (1 - splitT);
            const whip = Math.pow(u, 1.35);
            const sideSign = effectiveTargetX >= apparentX ? 1 : -1;
            const wildArc = Math.sin(u * Math.PI) * 58 * sideSign;
            bx = straightX + (effectiveTargetX - apparentX) * whip + wildArc;
            by = straightY + (effectiveTargetY - apparentY) * whip - Math.sin(u * Math.PI) * 26;
          }
        } else if (isCurve) {
          const p = evalQuadBezier(
            easedBall,
            startX,
            startY,
            cx,
            cy,
            effectiveTargetX,
            effectiveTargetY
          );
          bx = p.x;
          by = p.y;
        } else if (isAgile && !isMonsterTranceShot) {
          bx += Math.sin(easedBall * Math.PI) * (effectiveTargetX >= 320 ? -18 : 18);
        }

        const scale = 1 - 0.42 * easedBall;
        const spinSpeed =
          isModoDestroyerShot
            ? 1680
            : isDestroyerCurve || isInvertedCurve || isRinSub20Shot
              ? 1460
              : isCurve || isPowerShotAbility || isFiveStageShot
                ? 1180
                : isKunigamiPower
                  ? 980
                  : 760;
        setBallPos({ x: bx, y: by, scale, rot: easedBall * spinSpeed });

        // Trail sparks / water droplets / mythic aura / Reo chameleon aura
        if (
          isReoCopycat ||
          isKingShot ||
          isKunigamiPower ||
          isRinCurve ||
          isLuckShot ||
          isInvertedCurve ||
          isFiveStageShot ||
          isMonsterTranceShot
        ) {
          setSparkTrail((prev) => [
            ...prev.slice(-14),
            {
              x: bx + (Math.random() * 18 - 9),
              y: by + (Math.random() * 18 - 9),
              r:
                isKunigamiPower || isDestroyerCurve || isInvertedCurve || isModoDestroyerShot
                  ? 2.8 + Math.random() * 3.5
                  : 2.2 + Math.random() * 3.2,
            },
          ]);
        }

        const baseKeeperDelay = isMonsterTranceShot
          ? 0.52
          : isFiveStageShot
            ? 0.5
            : isPowerShotAbility
              ? 0.14
              : isHunterEye
                ? 0.44
                : isLuckShot
                  ? 0.48
                  : isModoDestroyerShot
                    ? 0.36
                    : isKingShot && kingFeintReady
                      ? 0.34
                      : isDestroyerCurve || isInvertedCurve || isRinSub20Shot
                        ? 0.3
                        : isFeint && !feintBaitSide
                          ? 0.28
                          : 0.2;
        const keeperDelay = confusedNow ? Math.min(0.56, baseKeeperDelay + 0.16) : baseKeeperDelay;
        const kt = clamp((t - keeperDelay) / (1 - keeperDelay), 0, 1);
        const easedKeeper = 1 - Math.pow(1 - kt, 2.5);
        const kx = keeperStartX + (keeperTargetX - keeperStartX) * easedKeeper;
        const ky = keeperStartY + (keeperTargetY - keeperStartY) * easedKeeper;
        const diveDelta = keeperTargetX - keeperStartX;
        const tilt = clamp(diveDelta * 0.22, -32, 32) * easedKeeper;

        setKeeperPos({ x: kx, y: ky, tilt });

        if (t < 1) {
          animRef.current = requestAnimationFrame(step);
        } else {
          animRef.current = null;
          setShooterOffset({ x: 0, y: 0 });

          const dist = Math.hypot(
            effectiveTargetX - keeperTargetX,
            effectiveTargetY - keeperTargetY
          );
          const baseSaveRadius = isMonsterTranceShot
            ? 11
            : isLuckShot || isFiveStageShot
              ? 14
              : isModoDestroyerShot
                ? 15
                : isHunterEye
                  ? 18
                  : isRinSub20Shot
                    ? 20
                    : isKunigamiPower
                      ? 22
                      : isDestroyerCurve || isInvertedCurve
                        ? 26
                        : isBarouSanrioShot
                          ? 23
                          : isKingShot
                            ? 34
                            : 46;
          const saveRadius = baseSaveRadius + (isReoTeamVCopycat ? 8 : 0);
          const isPowerBreakthrough =
            (isKunigamiPower || isKingShot) && dist >= saveRadius && dist <= 56;
          const saved = dist < saveRadius;

          const isCorner =
            isLuckShot ||
            ((effectiveTargetX <= GOAL_LEFT + 72 || effectiveTargetX >= GOAL_RIGHT - 72) &&
              effectiveTargetY <= GOAL_TOP + 54);

          if (saved) {
            soundEngine.playSaveThud();
            setShotResult({
              scored: false,
              message: '¡Atajada felina de Gagamaru Peluche!',
              coinsEarned: 0,
              isCorner: false,
            });
          } else {
            soundEngine.playGoalCheer();
            const reward =
              FREE_KICK_GOAL_REWARD + (isCorner ? FREE_KICK_CORNER_BONUS : 0);
            onGoalScored(reward);
            const baseGoalMessage = isMonsterTranceShot
              ? '¡MONSTER TRANCE! Dribló a Gagamaru en su salida y marcó el gol.'
              : isFiveStageShot
                ? '¡FIVE STAGE VOLLEY! Encadenó 4 amagues y definió al 5.º toque.'
                : yukimiyaPlan?.inverted
                  ? yukimiyaPlan.invertedDirection === 'to-right'
                    ? '¡GYRO SHOT! Apuntaste a la izquierda y la curva rompió el lado derecho.'
                    : '¡GYRO SHOT! Apuntaste a la derecha y la curva rompió el lado izquierdo.'
                  : isInvertedCurve
                    ? '¡GYRO SHOT MÍTICO! Venció a Gagamaru con su curva.'
                    : isLuckShot
                      ? '¡GOL DE LUCK! La pieza del rompecabezas aseguró un disparo relámpago.'
                      : isHunterEye
                        ? '¡OJO DE CAZADOR! Aiku tapó la visión a Gagamaru y el tiro curvo entró al ángulo preciso.'
                        : isPowerShotAbility
                          ? '¡POWER SHOT SALVAJE! Parecía recto, engañó a Gagamaru y rompió la red.'
                          : isModoDestroyerShot
                            ? '¡MODO DESTROYER! La curva extensa y agresiva de Rin Sub20 destrozó a Gagamaru.'
                            : isDestroyerCurve
                              ? '¡OJO DESTROYER! La curva agresiva con aura de agua destrozó a Gagamaru.'
                              : isRinSub20Shot
                                ? '¡CURVA ABIERTA SUB-20! El tiro agresivo de Rin Sub20 superó a Gagamaru.'
                                : isKingShot && kingFeintReady
                                  ? '¡GOLAZO DEL REY! La Finta del Rey y la curva destrozaron a Gagamaru.'
                                  : confusedNow
                                    ? '¡GOLAZO! Gagamaru se confundió por completo con el disparo.'
                                    : isPowerBreakthrough
                                      ? isKingShot
                                        ? '¡GOLAZO DE CHISPAS ROJAS! La potencia venció a Gagamaru.'
                                        : '¡CAÑONAZO IMPARABLE! La potencia y velocidad sobrepasaron a Gagamaru.'
                                      : isKunigamiPower
                                        ? '¡GOLAZO POTENTE DE KUNIGAMI! Disparo veloz directo a la red.'
                                        : isCurve
                                          ? '¡GOLAZO CURVO DE RIN! Su aura de agua superó a Gagamaru.'
                                          : isFeint && feintBaitSide
                                            ? '¡GOL DE AMAGUE! Gagamaru cayó en el engaño de Nagi.'
                                            : isCorner
                                              ? '¡GOLAZO AL ÁNGULO!'
                                              : '¡GOLAZO!';

            setShotResult({
              scored: true,
              message:
                isReoCopycat && effectiveCopiedSkill
                  ? isReoTeamVCopycat
                    ? `Reo Team V copió (~85% imperfecto) ${COPIED_SKILL_LABELS[effectiveCopiedSkill]} — ${baseGoalMessage}`
                    : `Reo copió ${COPIED_SKILL_LABELS[effectiveCopiedSkill]} — ${baseGoalMessage}`
                  : baseGoalMessage,
              coinsEarned: reward,
              isCorner,
            });
          }
          setPhase('RESULT');
        }
      };

      animRef.current = requestAnimationFrame(step);
    };

    if (isFeint && !feintBaitSide && !fiveStageReady && !isFiveStageShot) {
      setPhase('FEINTING');
      soundEngine.playFeint();
      setShooterOffset({ x: effectiveTargetX >= 320 ? -12 : 12, y: -3 });
      feintTimerRef.current = window.setTimeout(() => {
        setShooterOffset({ x: 0, y: 0 });
        startShotAnimation();
      }, 240);
    } else {
      startShotAnimation();
    }
  };

  const effectiveAimCorner = isYukimiyaActive && yukimiyaPreview
    ? { x: yukimiyaPreview.realTargetX, y: yukimiyaPreview.realTargetY }
    : aim;

  const isCornerAim =
    (effectiveAimCorner.x <= GOAL_LEFT + 72 || effectiveAimCorner.x >= GOAL_RIGHT - 72) &&
    effectiveAimCorner.y <= GOAL_TOP + 54;

  const getKickBadgeColor = (rarity?: Rarity) => {
    if (rarity === Rarity.MITICO) return 'text-fuchsia-300';
    if (rarity === Rarity.LEGENDARIO) return 'text-rose-400';
    if (rarity === Rarity.EPICO) return 'text-amber-300';
    if (rarity === Rarity.COMUN) return 'text-blue-300';
    return 'text-slate-300';
  };

  const isBarouActive = isBarouActiveFlag;
  const shooterX = clamp(ballOrigin.x - 68, 34, 596) + shooterOffset.x;
  const shooterY = ballOrigin.y - 2 + shooterOffset.y;

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Tiro Libre vs Gagamaru Peluche
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Apunta dentro de la portería y dispara según la habilidad de tu personaje. Cada gol
            otorga +{FREE_KICK_GOAL_REWARD} fichas (+{FREE_KICK_CORNER_BONUS} extra al ángulo).
          </p>
        </div>

        <div className="flex items-center gap-5 text-sm shrink-0">
          <div>
            <span className="text-slate-400">Goles: </span>
            <strong className="font-mono tabular-nums text-emerald-400">
              {progress.freeKickGoals}
            </strong>
          </div>
          <div>
            <span className="text-slate-400">Tiros: </span>
            <strong className="font-mono tabular-nums text-slate-200">
              {progress.freeKickAttempts}
            </strong>
          </div>
        </div>
      </div>

      {/* Main Split: Pitch + Shooter Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Pitch Canvas */}
        <div className="lg:col-span-8 rounded-2xl bg-[#131E36] border border-white/10 p-4 sm:p-6">
          {shooter ? (
            <>
              {/* Active Shooter Bar */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PlushieImage
                    plushie={shooter}
                    sizeClass="w-11 h-11"
                    roundedClass="rounded-xl"
                  />
                  <div>
                    <p className="font-display font-bold text-white text-sm sm:text-base">
                      {shooter.fullName}
                    </p>
                    <p className={`text-xs font-semibold ${getKickBadgeColor(shooter.rarity)}`}>
                      {shooter.kickStyleLabel}
                    </p>
                  </div>
                </div>

                {/* Special Controls: Rin Ojo Destroyer, Nagi Feint + Five Stage Volley, Bachira Monster Trance, Barou, Kunigami, Yukimiya */}
                <div className="flex flex-wrap items-center gap-2">
                  {(usesCurveNow || (isKunigamiActive && powerShotActive)) &&
                    !(isYukimiyaActive && yukimiyaPreview?.inverted) && (
                    <div
                      className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0F182C] border border-white/10"
                      role="group"
                      aria-label="Dirección de curva"
                    >
                      <button
                        type="button"
                        disabled={phase !== 'AIMING'}
                        onClick={() => setCurveDir('left')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          curveDir === 'left'
                            ? isKunigamiActive
                              ? 'bg-orange-500 text-slate-950'
                              : isRinActive
                                ? 'bg-cyan-500 text-slate-950'
                                : isYukimiyaActive
                                  ? 'bg-purple-500 text-white'
                                  : 'bg-rose-500 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <CornerUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Curva Izq</span>
                      </button>
                      <button
                        type="button"
                        disabled={phase !== 'AIMING'}
                        onClick={() => setCurveDir('right')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          curveDir === 'right'
                            ? isKunigamiActive
                              ? 'bg-orange-500 text-slate-950'
                              : isRinActive
                                ? 'bg-cyan-500 text-slate-950'
                                : isYukimiyaActive
                                  ? 'bg-purple-500 text-white'
                                  : 'bg-rose-500 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <CornerUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Curva Der</span>
                      </button>
                    </div>
                  )}

                  {isRinActive && (
                    <button
                      type="button"
                      disabled={phase !== 'AIMING' || (!isReoCopycat && destroyerEyeCd > 0)}
                      onClick={() => {
                        setDestroyerEyeActive((prev) => !prev);
                        setModoDestroyerActive(false);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        destroyerEyeActive
                          ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                          : 'bg-[#0F182C] hover:bg-[#172440] text-cyan-300 border border-cyan-400/40'
                      }`}
                    >
                      <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {!isReoCopycat && destroyerEyeCd > 0
                          ? `Ojo Destroyer (${destroyerEyeCd}t)`
                          : destroyerEyeActive
                            ? 'Ojo Destroyer: Activo'
                            : 'Ojo Destroyer'}
                      </span>
                    </button>
                  )}

                  {isRinSub20Active && (
                    <button
                      type="button"
                      disabled={phase !== 'AIMING' || (!isReoCopycat && modoDestroyerCd > 0)}
                      onClick={() => {
                        setModoDestroyerActive((prev) => !prev);
                        setDestroyerEyeActive(false);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        modoDestroyerActive
                          ? 'bg-teal-400 hover:bg-teal-300 text-slate-950'
                          : 'bg-[#0F182C] hover:bg-[#172440] text-teal-300 border border-teal-400/45'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {!isReoCopycat && modoDestroyerCd > 0
                          ? `Modo Destroyer (${modoDestroyerCd}t)`
                          : modoDestroyerActive
                            ? 'Modo Destroyer: Activo'
                            : 'Modo Destroyer'}
                      </span>
                    </button>
                  )}

                  {isKunigamiActive && (
                    <button
                      type="button"
                      disabled={phase !== 'AIMING' || (!isReoCopycat && powerShotCd > 0)}
                      onClick={() => setPowerShotActive((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        powerShotActive
                          ? 'bg-orange-500 hover:bg-orange-400 text-slate-950'
                          : 'bg-[#0F182C] hover:bg-[#172440] text-orange-300 border border-orange-400/40'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {!isReoCopycat && powerShotCd > 0
                          ? `Power Shot (${powerShotCd}t)`
                          : powerShotActive
                            ? 'Power Shot: Activo'
                            : 'Activar Power Shot'}
                      </span>
                    </button>
                  )}

                  {isReoCopycat && (
                    <button
                      type="button"
                      disabled={phase !== 'AIMING' || copiedSkill !== null || reoCopyCd > 0}
                      onClick={handleCopySkill}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        copiedSkill
                          ? 'bg-purple-500/20 text-fuchsia-200 border border-purple-400/50 cursor-default'
                          : 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                      }`}
                    >
                      <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {copiedSkill
                          ? `Copiado: ${COPIED_SKILL_LABELS[copiedSkill]}`
                          : reoCopyCd > 0
                            ? `Copiar en recarga (${reoCopyCd}t)`
                            : isReoTeamVCopycat
                              ? 'Copiar Básico–Épico (~85%)'
                              : 'Copiar habilidad al azar'}
                      </span>
                    </button>
                  )}

                  {isNagiActive && (
                    <>
                      <button
                        type="button"
                        disabled={
                          phase !== 'AIMING' ||
                          feintBaitSide !== null ||
                          fiveStageReady ||
                          (!isReoCopycat && nagiFeintCd > 0)
                        }
                        onClick={handleNagiFeint}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                          feintBaitSide
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40 cursor-default'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {!isReoCopycat && nagiFeintCd > 0
                            ? `Amagar (${nagiFeintCd}t)`
                            : feintBaitSide
                              ? 'Amague realizado'
                              : 'Amagar antes de patear'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={
                          phase !== 'AIMING' ||
                          fiveStageReady ||
                          (!isReoCopycat && fiveStageCd > 0)
                        }
                        onClick={() => handleFiveStageVolley(false)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                          fiveStageReady
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50 cursor-default'
                            : 'bg-[#0F182C] hover:bg-[#172440] text-amber-300 border border-amber-400/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {!isReoCopycat && fiveStageCd > 0
                            ? `Five Stage (${fiveStageCd}t)`
                            : fiveStageReady
                              ? 'Five Stage: 5.º Toque listo'
                              : 'Five Stage Volley'}
                        </span>
                      </button>
                    </>
                  )}

                  {isBachiraActive && (
                    <button
                      type="button"
                      disabled={
                        phase !== 'AIMING' ||
                        monsterTranceReady ||
                        (!isReoCopycat && monsterTranceCd > 0)
                      }
                      onClick={() => handleMonsterTrance(false)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        monsterTranceReady
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 cursor-default'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {!isReoCopycat && monsterTranceCd > 0
                          ? `Monster Trance (${monsterTranceCd}t)`
                          : monsterTranceReady
                            ? 'Monster Trance: Libre'
                            : 'Monster Trance'}
                      </span>
                    </button>
                  )}

                  {isBarouActive && (
                    <>
                      <button
                        type="button"
                        disabled={
                          phase !== 'AIMING' ||
                          kingFeintReady ||
                          (!isReoCopycat && kingFeintCd > 0)
                        }
                        onClick={() => handleKingFeint(false)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                          kingFeintReady
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 cursor-default'
                            : 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {!isReoCopycat && kingFeintCd > 0
                            ? `Finta del Rey (${kingFeintCd}t)`
                            : kingFeintReady
                              ? 'Finta del Rey lista'
                              : 'Finta del Rey'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={
                          phase !== 'AIMING' ||
                          hunterEyeActive ||
                          (!isReoCopycat && hunterEyeCd > 0)
                        }
                        onClick={() => handleHunterEye(false)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                          hunterEyeActive
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 cursor-default'
                            : 'bg-[#0F182C] hover:bg-[#172440] text-emerald-300 border border-emerald-400/40 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {!isReoCopycat && hunterEyeCd > 0
                            ? `Ojo de Cazador (${hunterEyeCd}t)`
                            : hunterEyeActive
                              ? 'Ojo de Cazador activo'
                              : 'Ojo de Cazador'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Status hints for character abilities */}
              {isReoCopycat && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-purple-500/15 border border-purple-400/40 px-3.5 py-2 text-xs text-fuchsia-200 flex items-center gap-2">
                  <Shuffle className="w-4 h-4 text-fuchsia-300 shrink-0" aria-hidden="true" />
                  <span>
                    {copiedSkill
                      ? isReoTeamVCopycat
                        ? `Reo Team V · Copia imperfecta (~85%): ${COPIED_SKILL_LABELS[copiedSkill]}.`
                        : `Camaleón Sub-20 · Reo copió: ${COPIED_SKILL_LABELS[copiedSkill]}.`
                      : reoCopyCd > 0
                        ? `Copiar en recarga (${reoCopyCd} ${reoCopyCd === 1 ? 'tiro' : 'tiros'}): este disparo será un tiro base.`
                        : isReoTeamVCopycat
                          ? 'Reo Team V: solo copia habilidades de Básico a Épico y de forma imperfecta (~85%). Pulsa «Copiar Básico–Épico» o dispara.'
                          : 'Pulsa «Copiar habilidad al azar» o dispara directo para que Reo copie cualquier habilidad al azar.'}
                  </span>
                </div>
              )}
              {isNagiActive && fiveStageReady && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-amber-500/15 border border-amber-400/50 px-3.5 py-2 text-xs text-amber-200 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>
                    ¡4 amagues completados! En el 5.º toque ya tienes la opción de disparar la
                    Five Stage Volley.
                  </span>
                </div>
              )}

              {isBachiraActive && monsterTranceReady && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-3.5 py-2 text-xs text-emerald-200 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  <span>
                    ¡Monster Trance! Gagamaru salió y Bachira lo dribló. ¡Apunta y define a puerta
                    abierta!
                  </span>
                </div>
              )}

              {isYukimiyaShooter && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-purple-500/15 border border-purple-400/40 px-3.5 py-2 text-xs text-fuchsia-200 flex items-center gap-2">
                  <Gem className="w-4 h-4 text-fuchsia-300 shrink-0" aria-hidden="true" />
                  <span>
                    {gyroInvertedCd > 0
                      ? `Gyro Shot Invertido en recarga (${gyroInvertedCd} ${gyroInvertedCd === 1 ? 'tiro' : 'tiros'}): este disparo irá con curva estándar.`
                      : yukimiyaPreview?.invertedDirection === 'to-right'
                        ? '¡Curva invertida! Al apuntar a la izquierda, el Gyro Shot de Yukimiya curvará hacia la derecha.'
                        : yukimiyaPreview?.invertedDirection === 'to-left'
                          ? '¡Curva invertida! Al apuntar a la derecha, el Gyro Shot de Yukimiya curvará hacia la izquierda.'
                          : 'Gyro Shot Mítico: apunta a la izquierda para ir a la derecha, o a la derecha para ir a la izquierda.'}
                  </span>
                </div>
              )}

              {isRinSub20Active && modoDestroyerActive && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-teal-500/15 border border-teal-400/50 px-3.5 py-2 text-xs text-teal-200 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-teal-300 shrink-0" aria-hidden="true" />
                  <span>
                    Modo Destroyer activo: curva mucho más extensa, abierta y agresiva que engaña
                    por completo a Gagamaru.
                  </span>
                </div>
              )}

              {isRinActive && destroyerEyeActive && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-cyan-500/15 border border-cyan-400/40 px-3.5 py-2 text-xs text-cyan-200 flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
                  <span>
                    Ojo Destroyer activo: la curva se vuelve más cerrada y agresiva con aura de
                    agua.
                  </span>
                </div>
              )}

              {isKunigamiActive && powerShotActive && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-orange-500/15 border border-orange-400/40 px-3.5 py-2 text-xs text-orange-200 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-orange-400 shrink-0" aria-hidden="true" />
                  <span>
                    Power Shot listo: saldrá recto para engañar a Gagamaru y tomará una curva
                    salvaje cuando se lance.
                  </span>
                </div>
              )}

              {isIsagiShooter && luckCd > 0 && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg px-3.5 py-2 text-xs flex items-center gap-2 border bg-slate-800/70 border-white/10 text-slate-300">
                  <Puzzle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>
                    Pieza «Luck» en recarga ({luckCd} {luckCd === 1 ? 'tiro' : 'tiros'}). Tiro recto estándar disponible.
                  </span>
                </div>
              )}

              {isIsagiActive && phase === 'AIMING' && (
                <div
                  className={`mb-3 rounded-lg px-3.5 py-2 text-xs flex items-center gap-2 border ${
                    isLuckAimed
                      ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                      : 'bg-sky-500/10 border-sky-400/35 text-sky-200'
                  }`}
                >
                  <Puzzle
                    className={`w-4 h-4 shrink-0 ${
                      isLuckAimed ? 'text-amber-300' : 'text-sky-300'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {isLuckAimed
                      ? '¡Pieza LUCK fijada! Tiro ultra rápido y asegurado.'
                      : `Pieza «Luck» apareció en el ${luckPiece.cornerLabel}. ¡Apunta allí para un tiro más rápido y asegurado!`}
                  </span>
                </div>
              )}

              {isBarouActive && hunterEyeActive && hunterTargetAngle && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-3.5 py-2 text-xs text-emerald-200 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  <span>
                    Ojo de Cazador: Aiku tapa la visión de Gagamaru y marca el{' '}
                    {hunterTargetAngle.cornerLabel} con tiro curvo.
                  </span>
                </div>
              )}

              {isBarouActive && kingFeintReady && !hunterEyeActive && phase === 'AIMING' && (
                <div className="mb-3 rounded-lg bg-rose-500/15 border border-rose-500/40 px-3.5 py-2 text-xs text-rose-200 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                  <span>
                    Gagamaru está distraído a la izquierda tras tu drible. ¡Apunta y dispara curvo!
                  </span>
                </div>
              )}

              {/* Interactive Football Pitch SVG */}
              <div className="relative rounded-xl overflow-hidden border border-white/15 bg-[#0A3622] select-none">
                <svg
                  ref={svgRef}
                  viewBox="0 0 640 380"
                  className={`w-full h-auto block ${
                    phase === 'AIMING' ? 'cursor-crosshair' : 'cursor-default'
                  }`}
                  onPointerMove={handlePointerMove}
                  onClick={handleSvgClick}
                  role="img"
                  aria-label="Campo de tiro libre contra Gagamaru Peluche"
                >
                  <defs>
                    <clipPath id="keeper-clip">
                      <circle cx="0" cy="0" r="28" />
                    </clipPath>
                    <clipPath id="aiku-clip">
                      <circle cx="0" cy="0" r="24" />
                    </clipPath>
                    <clipPath id="shooter-clip">
                      <circle cx="0" cy="0" r="22" />
                    </clipPath>
                    <pattern id="goal-net" width="14" height="14" patternUnits="userSpaceOnUse">
                      <path
                        d="M 14 0 L 0 0 0 14"
                        fill="none"
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth="1"
                      />
                    </pattern>
                    <radialGradient id="king-red-aura" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(239,68,68,0.55)" />
                      <stop offset="65%" stopColor="rgba(220,38,38,0.25)" />
                      <stop offset="100%" stopColor="rgba(220,38,38,0)" />
                    </radialGradient>
                    <radialGradient id="water-aura" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(34,211,238,0.58)" />
                      <stop offset="60%" stopColor="rgba(6,182,212,0.28)" />
                      <stop offset="100%" stopColor="rgba(6,182,212,0)" />
                    </radialGradient>
                    <radialGradient id="mythic-purple-aura" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(168,85,247,0.62)" />
                      <stop offset="60%" stopColor="rgba(147,51,234,0.28)" />
                      <stop offset="100%" stopColor="rgba(147,51,234,0)" />
                    </radialGradient>
                    <radialGradient id="trance-yellow-aura" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(250,204,21,0.56)" />
                      <stop offset="60%" stopColor="rgba(16,185,129,0.26)" />
                      <stop offset="100%" stopColor="rgba(16,185,129,0)" />
                    </radialGradient>
                  </defs>

                  {/* Stadium Backdrop */}
                  <rect x="0" y="0" width="640" height="92" fill="#0B1324" />
                  <rect x="0" y="88" width="640" height="6" fill="#1E293B" />

                  {/* Turf Alternating Stripes */}
                  <rect x="0" y="94" width="640" height="286" fill="#0F5132" />
                  <rect x="0" y="138" width="640" height="44" fill="#135D3A" />
                  <rect x="0" y="226" width="640" height="48" fill="#135D3A" />
                  <rect x="0" y="320" width="640" height="60" fill="#135D3A" />

                  {/* Penalty Box Lines */}
                  <path
                    d="M 55 212 L 90 164 L 550 164 L 585 212"
                    fill="none"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="2.5"
                  />
                  <line
                    x1="20"
                    y1="212"
                    x2="620"
                    y2="212"
                    stroke="rgba(255,255,255,0.5)"
                    strokeWidth="2.5"
                  />

                  {/* Goal Net & Frame */}
                  <rect
                    x={GOAL_LEFT}
                    y={GOAL_TOP}
                    width={GOAL_RIGHT - GOAL_LEFT}
                    height={GOAL_BOTTOM - GOAL_TOP}
                    fill="url(#goal-net)"
                  />

                  {/* Corner Bonus Zones */}
                  {phase === 'AIMING' && (
                    <>
                      <rect
                        x={GOAL_LEFT + 4}
                        y={GOAL_TOP + 4}
                        width="68"
                        height="50"
                        rx="6"
                        fill="rgba(245,158,11,0.12)"
                        stroke="rgba(245,158,11,0.35)"
                        strokeDasharray="4 4"
                      />
                      <rect
                        x={GOAL_RIGHT - 72}
                        y={GOAL_TOP + 4}
                        width="68"
                        height="50"
                        rx="6"
                        fill="rgba(245,158,11,0.12)"
                        stroke="rgba(245,158,11,0.35)"
                        strokeDasharray="4 4"
                      />
                    </>
                  )}

                  {/* White Goalposts & Crossbar */}
                  <path
                    d={`M ${GOAL_LEFT} ${GOAL_BOTTOM} L ${GOAL_LEFT} ${GOAL_TOP} L ${GOAL_RIGHT} ${GOAL_TOP} L ${GOAL_RIGHT} ${GOAL_BOTTOM}`}
                    fill="none"
                    stroke="#F8FAFC"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Isagi's Random Corner "Luck" Puzzle Piece */}
                  {isIsagiActive && (
                    <g transform={`translate(${luckPiece.x}, ${luckPiece.y})`} pointerEvents="none">
                      <circle
                        cx="0"
                        cy="0"
                        r={isLuckAimed ? 27 : 23}
                        fill={isLuckAimed ? 'rgba(250,204,21,0.32)' : 'rgba(56,189,248,0.22)'}
                        stroke={isLuckAimed ? '#FACC15' : '#38BDF8'}
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                      {/* Jigsaw puzzle piece silhouette */}
                      <path
                        d="M -13 -13 L -4 -13 C -4 -19 4 -19 4 -13 L 13 -13 L 13 -4 C 19 -4 19 4 13 4 L 13 13 L 4 13 C 4 8 -4 8 -4 13 L -13 13 L -13 4 C -8 4 -8 -4 -13 -4 Z"
                        fill={isLuckAimed ? '#FACC15' : '#38BDF8'}
                        fillOpacity="0.92"
                        stroke="#0B1324"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                      <text
                        x="0"
                        y="2.5"
                        fill="#0B1324"
                        fontSize="7.5"
                        fontWeight="900"
                        fontFamily="Outfit, sans-serif"
                        textAnchor="middle"
                      >
                        LUCK
                      </text>
                    </g>
                  )}

                  {/* Barou "Ojo de Cazador": Precise Curved Angle Highlight */}
                  {isBarouActive && hunterEyeActive && hunterTargetAngle && (
                    <g
                      transform={`translate(${hunterTargetAngle.x}, ${hunterTargetAngle.y})`}
                      pointerEvents="none"
                    >
                      <circle
                        cx="0"
                        cy="0"
                        r="24"
                        fill="rgba(16,185,129,0.24)"
                        stroke="#34D399"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                      <circle cx="0" cy="0" r="7" fill="#34D399" />
                      <rect
                        x="-42"
                        y="26"
                        width="84"
                        height="14"
                        rx="4"
                        fill="#0B1324"
                        fillOpacity="0.88"
                      />
                      <text
                        x="0"
                        y="35.5"
                        fill="#6EE7B7"
                        fontSize="7.5"
                        fontWeight="800"
                        fontFamily="Outfit, sans-serif"
                        textAnchor="middle"
                      >
                        ÁNGULO PRECISO
                      </text>
                    </g>
                  )}

                  {/* Fake Shot Telegraph during Barou's Finta del Rey */}
                  {kingFakeShotFlash && (
                    <line
                      x1={BALL_START_X}
                      y1={BALL_START_Y}
                      x2={210}
                      y2={145}
                      stroke="#EF4444"
                      strokeWidth="4"
                      strokeDasharray="5 5"
                      strokeOpacity="0.85"
                    />
                  )}

                  {/* Aim Trajectory Preview */}
                  {phase === 'AIMING' && (
                    <g pointerEvents="none">
                      {isKunigamiActive && powerShotActive && (() => {
                        const { apparentX, apparentY } = computePowerShotApparentTarget(
                          aim.x,
                          aim.y,
                          curveDir
                        );
                        return (
                          <line
                            x1={ballOrigin.x}
                            y1={ballOrigin.y}
                            x2={apparentX}
                            y2={apparentY}
                            stroke="#FDBA74"
                            strokeWidth="2"
                            strokeDasharray="4 6"
                            strokeOpacity="0.35"
                          />
                        );
                      })()}

                      <path
                        d={buildPreviewPath()}
                        fill="none"
                        stroke={
                          isLuckAimed
                            ? '#FACC15'
                            : isYukimiyaActive
                              ? '#C084FC'
                              : isBarouActive && hunterEyeActive
                                ? '#34D399'
                                : isBarouActive
                                  ? '#EF4444'
                                  : isRinActive
                                    ? destroyerEyeActive
                                      ? '#22D3EE'
                                      : '#38BDF8'
                                    : isKunigamiActive
                                      ? '#FB923C'
                                      : isBachiraActive && monsterTranceReady
                                        ? '#34D399'
                                        : isNagiActive
                                          ? '#FBBF24'
                                          : isReoCopycat
                                            ? '#C084FC'
                                            : '#60A5FA'
                        }
                        strokeWidth={
                          isBarouActive ||
                          isKunigamiActive ||
                          isYukimiyaActive ||
                          isReoCopycat ||
                          isLuckAimed ||
                          (isRinActive && destroyerEyeActive) ||
                          (isBachiraActive && monsterTranceReady)
                            ? '4'
                            : '3'
                        }
                        strokeDasharray="7 6"
                      />

                      <g transform={`translate(${aim.x}, ${aim.y})`}>
                        <circle
                          cx="0"
                          cy="0"
                          r="16"
                          fill="rgba(255,255,255,0.1)"
                          stroke={isLuckAimed || isCornerAim ? '#FBBF24' : '#FFFFFF'}
                          strokeWidth="2"
                        />
                        <circle
                          cx="0"
                          cy="0"
                          r="4"
                          fill={isLuckAimed || isCornerAim ? '#FBBF24' : '#FFFFFF'}
                        />
                      </g>

                      {isYukimiyaActive && yukimiyaPreview?.inverted && (
                        <g
                          transform={`translate(${yukimiyaPreview.realTargetX}, ${yukimiyaPreview.realTargetY})`}
                        >
                          <circle
                            cx="0"
                            cy="0"
                            r="20"
                            fill="rgba(168,85,247,0.22)"
                            stroke="#E879F9"
                            strokeWidth="2"
                            strokeDasharray="4 3"
                          />
                          <circle cx="0" cy="0" r="6" fill="#FACC15" />
                          <rect
                            x="-40"
                            y="22"
                            width="80"
                            height="14"
                            rx="4"
                            fill="#0B1324"
                            fillOpacity="0.9"
                          />
                          <text
                            x="0"
                            y="31.5"
                            fill="#F0ABFC"
                            fontSize="7"
                            fontWeight="800"
                            fontFamily="Outfit, sans-serif"
                            textAnchor="middle"
                          >
                            {yukimiyaPreview.invertedDirection === 'to-right'
                              ? 'CURVA A DER'
                              : 'CURVA A IZQ'}
                          </text>
                        </g>
                      )}
                    </g>
                  )}

                  {/* Five Stage Volley Counter Overlay */}
                  {phase === 'FIVE_STAGE' && (
                    <g transform="translate(320, 40)" pointerEvents="none">
                      <rect
                        x="-115"
                        y="-15"
                        width="230"
                        height="26"
                        rx="8"
                        fill="#0B1324"
                        fillOpacity="0.92"
                        stroke="#FBBF24"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="2"
                        fill="#FDE047"
                        fontSize="11"
                        fontWeight="800"
                        fontFamily="Outfit, sans-serif"
                        textAnchor="middle"
                      >
                        FIVE STAGE VOLLEY · AMAGUE {fiveStageStep}/4
                      </text>
                    </g>
                  )}

                  {/* Spark, Water Droplet & Mythic Aura Trail */}
                  {(isBarouActive ||
                    isKunigamiActive ||
                    isRinActive ||
                    isIsagiActive ||
                    isYukimiyaActive ||
                    isNagiActive ||
                    isBachiraActive ||
                    isReoCopycat) &&
                    sparkTrail.map((sp, idx) => (
                      <g key={`spark-${idx}`} pointerEvents="none">
                        <circle
                          cx={sp.x}
                          cy={sp.y}
                          r={sp.r}
                          fill={
                            isBarouActive
                              ? '#EF4444'
                              : isKunigamiActive
                                ? '#FB923C'
                                : isRinActive
                                  ? '#06B6D4'
                                  : isYukimiyaActive || isReoCopycat
                                    ? '#A855F7'
                                    : isNagiActive
                                      ? '#FBBF24'
                                      : isBachiraActive
                                        ? '#10B981'
                                        : '#38BDF8'
                          }
                          fillOpacity={0.38 + (idx / sparkTrail.length) * 0.6}
                        />
                        {isRinActive ? (
                          <circle
                            cx={sp.x}
                            cy={sp.y}
                            r={sp.r + 3}
                            fill="none"
                            stroke="#67E8F9"
                            strokeWidth="1"
                            strokeOpacity="0.65"
                          />
                        ) : (
                          <path
                            d={`M ${sp.x - 4} ${sp.y} L ${sp.x + 4} ${sp.y} M ${sp.x} ${sp.y - 4} L ${sp.x} ${sp.y + 4}`}
                            stroke={
                              isBarouActive
                                ? '#FCA5A5'
                                : isKunigamiActive
                                  ? '#FED7AA'
                                  : isYukimiyaActive
                                    ? '#F0ABFC'
                                    : '#FDE047'
                            }
                            strokeWidth="1.5"
                          />
                        )}
                      </g>
                    ))}

                  {/* Goalkeeper: Gagamaru Peluche */}
                  <g
                    transform={`translate(${keeperPos.x}, ${keeperPos.y}) rotate(${keeperPos.tilt})`}
                    pointerEvents="none"
                  >
                    <ellipse cx="0" cy="34" rx="26" ry="7" fill="rgba(0,0,0,0.35)" />
                    <circle cx="-36" cy="2" r="9" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
                    <circle cx="36" cy="2" r="9" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
                    <circle
                      cx="0"
                      cy="0"
                      r="30"
                      fill="#FFFFFF"
                      stroke={keeperConfused ? '#F59E0B' : '#38BDF8'}
                      strokeWidth="3"
                    />
                    <image
                      href={GAGAMARU_GOALKEEPER.imagePath}
                      x="-28"
                      y="-28"
                      width="56"
                      height="56"
                      clipPath="url(#keeper-clip)"
                      preserveAspectRatio="xMidYMid meet"
                    />
                    {keeperConfused && (phase === 'SHOOTING' || phase === 'RESULT') && (
                      <g transform="translate(26, -34)">
                        <rect x="-14" y="-10" width="28" height="17" rx="5" fill="#F59E0B" />
                        <text
                          x="0"
                          y="2"
                          fill="#0B1324"
                          fontSize="11"
                          fontWeight="900"
                          fontFamily="Outfit, sans-serif"
                          textAnchor="middle"
                        >
                          ¿?!
                        </text>
                      </g>
                    )}
                    {isBarouActive && hunterEyeActive && (
                      <g transform="translate(0, -37)">
                        <rect x="-32" y="-9" width="64" height="14" rx="4" fill="#0B1324" fillOpacity="0.9" />
                        <text
                          x="0"
                          y="1"
                          fill="#6EE7B7"
                          fontSize="7.5"
                          fontWeight="800"
                          fontFamily="Outfit, sans-serif"
                          textAnchor="middle"
                        >
                          SIN VISIÓN
                        </text>
                      </g>
                    )}
                    <rect
                      x="-36"
                      y="32"
                      width="72"
                      height="16"
                      rx="4"
                      fill="#0B1324"
                      fillOpacity="0.85"
                    />
                    <text
                      x="0"
                      y="43"
                      fill="#E2E8F0"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="Outfit, sans-serif"
                      textAnchor="middle"
                    >
                      GAGAMARU #6
                    </text>
                  </g>

                  {/* Defender: Oliver Aiku blocking Gagamaru's vision during Barou's "Ojo de Cazador" */}
                  {isBarouActive && hunterEyeActive && (() => {
                    const aikuX = clamp((ballOrigin.x + keeperPos.x) / 2, 235, 405);
                    const aikuY = 224;
                    return (
                      <g transform={`translate(${aikuX}, ${aikuY})`} pointerEvents="none">
                        <line
                          x1="0"
                          y1="-24"
                          x2={keeperPos.x - aikuX}
                          y2={keeperPos.y - aikuY + 18}
                          stroke="#34D399"
                          strokeWidth="2"
                          strokeDasharray="4 4"
                          strokeOpacity="0.7"
                        />
                        <ellipse cx="0" cy="27" rx="22" ry="6" fill="rgba(0,0,0,0.38)" />
                        <circle
                          cx="0"
                          cy="0"
                          r="26"
                          fill="#FFFFFF"
                          stroke="#10B981"
                          strokeWidth="3"
                        />
                        <image
                          href={AIKU_DEFENDER.imagePath}
                          x="-24"
                          y="-24"
                          width="48"
                          height="48"
                          clipPath="url(#aiku-clip)"
                          preserveAspectRatio="xMidYMid meet"
                        />
                        <rect
                          x="-28"
                          y="26"
                          width="56"
                          height="15"
                          rx="4"
                          fill="#0B1324"
                          fillOpacity="0.9"
                        />
                        <text
                          x="0"
                          y="36.5"
                          fill="#6EE7B7"
                          fontSize="8.5"
                          fontWeight="800"
                          fontFamily="Outfit, sans-serif"
                          textAnchor="middle"
                        >
                          AIKU #2
                        </text>
                      </g>
                    );
                  })()}

                  {/* Shooter Plushie beside the ball (with Red Spark Aura for Barou & Water Aura for Rin) */}
                  <g
                    transform={`translate(${shooterX}, ${shooterY})`}
                    pointerEvents="none"
                    style={{ transition: 'transform 140ms ease-out' }}
                  >
                    {isBarouActive && (
                      <g>
                        <circle cx="0" cy="0" r="46" fill="url(#king-red-aura)" />
                        <path
                          d="M -32 -18 L -24 -26 L -20 -16 M 28 -22 L 35 -12 L 24 -10 M -28 18 L -34 26 M 26 20 L 34 28"
                          fill="none"
                          stroke="#EF4444"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                        <circle cx="-34" cy="-2" r="2.5" fill="#FCA5A5" />
                        <circle cx="34" cy="4" r="2.5" fill="#EF4444" />
                        <circle cx="0" cy="-34" r="2.5" fill="#FCA5A5" />
                      </g>
                    )}

                    {isRinActive && (
                      <g>
                        <circle cx="0" cy="0" r={destroyerEyeActive ? 50 : 42} fill="url(#water-aura)" />
                        <circle
                          cx="0"
                          cy="0"
                          r={destroyerEyeActive ? 34 : 29}
                          fill="none"
                          stroke="#22D3EE"
                          strokeWidth="1.6"
                          strokeDasharray="6 4"
                          strokeOpacity="0.8"
                        />
                        <circle cx="-32" cy="-12" r="2.8" fill="#67E8F9" />
                        <circle cx="32" cy="10" r="2.8" fill="#06B6D4" />
                        <circle cx="10" cy="-34" r="2.4" fill="#A5F3FC" />
                      </g>
                    )}

                    {(isYukimiyaActive || (isReoCopycat && !isBarouActive && !isRinActive)) && (
                      <g>
                        <circle cx="0" cy="0" r="46" fill="url(#mythic-purple-aura)" />
                        <circle
                          cx="0"
                          cy="0"
                          r="32"
                          fill="none"
                          stroke="#E879F9"
                          strokeWidth="1.8"
                          strokeDasharray="5 4"
                        />
                        <circle cx="-32" cy="-10" r="2.6" fill="#FACC15" />
                        <circle cx="32" cy="8" r="2.6" fill="#E879F9" />
                      </g>
                    )}

                    {isBachiraActive && monsterTranceReady && (
                      <circle cx="0" cy="0" r="42" fill="url(#trance-yellow-aura)" />
                    )}

                    <ellipse cx="0" cy="26" rx="18" ry="5" fill="rgba(0,0,0,0.35)" />
                    <circle
                      cx="0"
                      cy="0"
                      r="24"
                      fill="#FFFFFF"
                      stroke={
                        isBarouActive
                          ? '#EF4444'
                          : isRinActive
                            ? '#06B6D4'
                            : isYukimiyaActive || isReoCopycat
                              ? '#A855F7'
                              : shooter.accentHex
                      }
                      strokeWidth={
                        isBarouActive || isRinActive || isYukimiyaActive || isReoCopycat
                          ? '3'
                          : '2.5'
                      }
                    />
                    <image
                      href={shooter.imagePath}
                      x="-22"
                      y="-22"
                      width="44"
                      height="44"
                      clipPath="url(#shooter-clip)"
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </g>

                  {/* Football */}
                  <g
                    transform={`translate(${ballPos.x}, ${ballPos.y}) scale(${ballPos.scale}) rotate(${ballPos.rot})`}
                    pointerEvents="none"
                  >
                    {isBarouActive && (
                      <circle cx="0" cy="0" r="22" fill="url(#king-red-aura)" />
                    )}
                    {isRinActive && (
                      <circle cx="0" cy="0" r={destroyerEyeActive ? 26 : 21} fill="url(#water-aura)" />
                    )}
                    {(isYukimiyaActive || (isReoCopycat && !isBarouActive && !isRinActive)) && (
                      <circle cx="0" cy="0" r="24" fill="url(#mythic-purple-aura)" />
                    )}
                    <circle cx="0" cy="14" r="11" fill="rgba(0,0,0,0.3)" />
                    <circle
                      cx="0"
                      cy="0"
                      r="13"
                      fill="#FFFFFF"
                      stroke={
                        isBarouActive
                          ? '#EF4444'
                          : isRinActive
                            ? '#06B6D4'
                            : isYukimiyaActive || isReoCopycat
                              ? '#A855F7'
                              : isKunigamiActive
                                ? '#F97316'
                                : isLuckAimed || fiveStageReady
                                  ? '#FACC15'
                                  : monsterTranceReady
                                    ? '#10B981'
                                    : '#0F172A'
                      }
                      strokeWidth={
                        isBarouActive ||
                        isKunigamiActive ||
                        isRinActive ||
                        isYukimiyaActive ||
                        isReoCopycat
                          ? '3'
                          : '2.5'
                      }
                    />
                    <polygon points="0,-6 6,-1 4,6 -4,6 -6,-1" fill="#0F172A" />
                  </g>
                </svg>

                {/* Result Overlay Banner */}
                {phase === 'RESULT' && shotResult && (
                  <div className="absolute inset-x-4 bottom-4 rounded-xl bg-[#0B1324]/95 border border-white/15 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-modal-pop">
                    <div>
                      <p
                        className={`font-display text-lg font-extrabold ${
                          shotResult.scored ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {shotResult.message}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {shotResult.scored
                          ? `Has ganado +${shotResult.coinsEarned} fichas para tu colección.`
                          : 'Ajusta tu puntería o aprovecha las habilidades de otro personaje.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={resetShot}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Nuevo tiro</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Preset Aim + Primary Shoot Button */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={phase !== 'AIMING'}
                    onClick={() => setAim({ x: 150, y: 92 })}
                    className="px-3 py-1.5 rounded-lg bg-[#0F182C] hover:bg-[#172440] text-slate-300 border border-white/10 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Ángulo Izq
                  </button>
                  <button
                    type="button"
                    disabled={phase !== 'AIMING'}
                    onClick={() => setAim({ x: 320, y: 120 })}
                    className="px-3 py-1.5 rounded-lg bg-[#0F182C] hover:bg-[#172440] text-slate-300 border border-white/10 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Centro
                  </button>
                  <button
                    type="button"
                    disabled={phase !== 'AIMING'}
                    onClick={() => setAim({ x: 490, y: 92 })}
                    className="px-3 py-1.5 rounded-lg bg-[#0F182C] hover:bg-[#172440] text-slate-300 border border-white/10 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Ángulo Der
                  </button>
                </div>

                {phase === 'RESULT' ? (
                  <button
                    type="button"
                    onClick={resetShot}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Tirar otra vez</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={phase !== 'AIMING'}
                    onClick={() => fireShot(aim.x, aim.y)}
                    className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-display text-sm font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                      isYukimiyaActive || (isReoCopycat && !copiedSkill)
                        ? 'bg-purple-600 hover:bg-purple-500 text-white'
                        : isBarouActive
                          ? hunterEyeActive
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-rose-600 hover:bg-rose-500 text-white'
                          : isRinSub20Active && modoDestroyerActive
                            ? 'bg-teal-400 hover:bg-teal-300 text-slate-950'
                            : isRinActive && destroyerEyeActive
                              ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                              : isKunigamiActive
                                ? 'bg-orange-500 hover:bg-orange-400 text-slate-950'
                                : isLuckAimed || fiveStageReady
                                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    <Target className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isReoCopycat && !copiedSkill
                        ? reoCopyCd > 0
                          ? `Disparar tiro base (Copiar ${reoCopyCd}t)`
                          : 'Copiar y disparar al azar'
                        : isYukimiyaActive
                          ? yukimiyaPreview?.inverted
                            ? 'Disparar Curva Invertida'
                            : 'Disparar Gyro Shot'
                          : isYukimiyaShooter
                            ? `Disparar Gyro Estándar (${gyroInvertedCd}t)`
                            : isNagiActive && fiveStageReady
                            ? '5.º Toque: Disparar Five Stage Volley'
                            : isBachiraActive && monsterTranceReady
                              ? 'Rematar tras Monster Trance'
                              : isBarouActive && hunterEyeActive
                                ? 'Disparar Ojo de Cazador'
                                : isBarouActive && kingFeintReady
                                  ? 'Disparar curvo (Rey)'
                                  : isRinSub20Active && modoDestroyerActive
                                    ? 'Disparar Modo Destroyer'
                                    : isRinActive && destroyerEyeActive
                                      ? 'Disparar Ojo Destroyer'
                                      : isKunigamiActive && powerShotActive
                                        ? 'Disparar Power Shot'
                                        : isLuckAimed
                                          ? 'Disparar Pieza Luck'
                                          : 'Disparar tiro libre'}
                    </span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="py-16 px-4 text-center flex flex-col items-center">
              <p className="font-display text-lg font-bold text-white">
                Necesitas al menos 1 personaje para patear tiros libres
              </p>
              <p className="mt-2 text-sm text-slate-400 max-w-sm">
                Gira la ruleta para desbloquear tu primer peluche y enfrentarte a Gagamaru en la
                portería.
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

        {/* Right Panel: Goalkeeper Info & Shooter Selection */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[#131E36] border border-white/10 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300 mb-3">
              <Shield className="w-4 h-4" aria-hidden="true" />
              <span>Arquero rival</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-white ring-2 ring-sky-400/70 overflow-hidden shrink-0 flex items-center justify-center">
                <img
                  src={GAGAMARU_GOALKEEPER.imagePath}
                  alt={GAGAMARU_GOALKEEPER.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1"
                />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-white">
                  {GAGAMARU_GOALKEEPER.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {GAGAMARU_GOALKEEPER.teamLabel} · Dorsal {GAGAMARU_GOALKEEPER.jerseyNumber}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Reflejos rápidos. Distráelo con la Finta del Rey de Barou o amagues de Nagi.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#131E36] border border-white/10 p-5">
            <div className="flex items-center gap-2 mb-1">
              <Crosshair className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-white">Elige tu tirador</h3>
            </div>
            <p className="text-xs text-slate-400 mb-3.5">
              Cada personaje patea con su estilo propio:
            </p>

            <ul className="space-y-2" aria-label="Tiradores disponibles">
              {PLUSHIE_LIST.map((plushie) => {
                const isUnlocked = (progress.collection[plushie.id]?.totalObtained ?? 0) > 0;
                const isSelected = shooter?.id === plushie.id;

                return (
                  <li key={plushie.id}>
                    <button
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => onSelectShooter(plushie.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors flex items-center gap-3 ${
                        !isUnlocked
                          ? 'bg-[#0C1425] border-white/5 opacity-60 cursor-not-allowed'
                          : isSelected
                            ? 'bg-[#1B2B4B] border-emerald-400/50 cursor-pointer'
                            : 'bg-[#0F182C] hover:bg-[#172440] border-white/10 cursor-pointer'
                      }`}
                    >
                      <PlushieImage
                        plushie={plushie}
                        sizeClass="w-11 h-11 shrink-0"
                        roundedClass="rounded-lg"
                        silhouette={!isUnlocked}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-xs text-white truncate">
                            {isUnlocked ? plushie.fullName : '??? (Bloqueado)'}
                          </span>
                          {!isUnlocked && (
                            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p
                          className={`text-[11px] font-medium truncate ${getKickBadgeColor(
                            plushie.rarity
                          )}`}
                        >
                          {plushie.kickStyleLabel}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-2xl bg-[#131E36] border border-white/10 p-4 flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Recompensa por gol</span>
            </div>
            <span className="font-mono font-bold tabular-nums text-amber-300">
              +{FREE_KICK_GOAL_REWARD} F / +{FREE_KICK_GOAL_REWARD + FREE_KICK_CORNER_BONUS} F
              ángulo
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
};
