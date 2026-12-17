import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Droplets,
  Eye,
  Flame,
  Footprints,
  Gem,
  Play,
  Puzzle,
  RotateCcw,
  Send,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  AIKU_DEFENDER,
  CHEMICAL_REACTIONS,
  GAGAMARU_GOALKEEPER,
  PLUSHIES,
  PLUSHIE_LIST,
} from '../data/plushies';
import { PlushieId, Rarity, SavedProgress } from '../types/game';
import { soundEngine } from '../utils/sound';
import { PlushieImage } from './PlushieImage';

interface MatchArenaProps {
  progress: SavedProgress;
  onMatchComplete: (result: {
    won: boolean;
    draw: boolean;
    coinsEarned: number;
    supremeEarned: number;
  }) => void;
  onGoToRoulette: () => void;
}

type MatchPhase = 'PRE_MATCH' | 'PLAYING' | 'FINISHED';
type TurnOwner = 'PLAYER' | 'RIVAL' | 'ANIMATING';
type PlayerSubStep =
  | 'SELECT_MOVE'
  | 'SELECT_ACTION'
  | 'SELECT_PASS_TARGET'
  | 'SELECT_DRIBBLE_TILE'
  | 'SELECT_SHOOT_ZONE'
  | 'SELECT_GYRO_ZONE';

type GoalZone = 'TOP' | 'MID' | 'BOT';

export type MatchSkillKey =
  | 'dribble'
  | 'luck'
  | 'powerShot'
  | 'monsterTrance'
  | 'nagiFeint'
  | 'fiveStage'
  | 'miTesoro'
  | 'kingFeint'
  | 'hunterEye'
  | 'destroyerEye'
  | 'modoDestroyer'
  | 'gyroInverted'
  | 'reoCopy';

interface AbilityButtonSpec {
  key: MatchSkillKey;
  label: string;
  cooldownTurns: number;
  requiresBall: boolean;
  tone: 'amber' | 'orange' | 'emerald' | 'rose' | 'cyan' | 'teal' | 'purple' | 'sky';
}

interface SkillMeta {
  skillName: string;
  shortDesc: string;
  colorClass: string;
  accentHex: string;
  abilities: AbilityButtonSpec[];
}

interface RivalSquad {
  teamName: string;
  members: PlushieId[];
}

interface TurnPlayer {
  uid: string;
  plushieId: PlushieId;
  team: 'player' | 'rival';
  col: number; // 0..11
  row: number; // 0..6
  homeCol: number;
  homeRow: number;
  skillCooldowns: Partial<Record<MatchSkillKey, number>>;
  stunTurns: number;
  shielded: boolean;
}

interface BallAnimState {
  x: number;
  y: number;
  pathD: string | null;
  color: string;
  sparks?: Array<{ x: number; y: number }>;
  water?: boolean;
}

interface MatchTurnState {
  round: number;
  maxRounds: number;
  turnOwner: TurnOwner;
  subStep: PlayerSubStep;
  hasMovedThisTurn: boolean;
  players: TurnPlayer[];
  activePlayerUid: string;
  ballOwnerUid: string | null;
  ballCol: number;
  ballRow: number;
  playerScore: number;
  rivalScore: number;
  playerKeeperRow: number;
  rivalKeeperRow: number;
  rivalKeeperOut: boolean;
  keeperDistractedForTeam: 'player' | 'rival' | null;
  aikuCol: number | null;
  aikuRow: number | null;
  luckTile: { col: number; row: number } | null;
  bannerText: string;
  turnLog: string[];
}

const COLS = 12;
const ROWS = 7;
const SVG_W = 1140;
const SVG_H = 620;
const PITCH_X = 68;
const PITCH_Y = 34;
const PITCH_W = 1004;
const PITCH_H = 552;
const CELL_W = PITCH_W / COLS;
const CELL_H = PITCH_H / ROWS;
const MAX_ROUNDS = 12;
const MAX_LINEUP = 5;

const SKILL_COOLDOWNS: Record<MatchSkillKey, number> = {
  dribble: 2,
  nagiFeint: 2,
  luck: 3,
  powerShot: 3,
  monsterTrance: 3,
  kingFeint: 3,
  destroyerEye: 3,
  gyroInverted: 3,
  reoCopy: 3,
  fiveStage: 4,
  hunterEye: 4,
  modoDestroyer: 4,
  miTesoro: 4,
};

const RIVAL_TEAM_NAMES = [
  'Bastard Peluche XI',
  'Selección Sub-20 Ego',
  'P·X·G Destructores',
  'Manshine Peluche City',
  'Ubers Muralla',
  'FC Barcha Trance',
];

const SKILL_META: Record<PlushieId, SkillMeta> = {
  isagi_team_z: {
    skillName: 'Pieza Luck',
    shortDesc: 'Pieza Luck aleatoria en el campo + tiro relámpago asegurado.',
    colorClass: 'text-sky-300',
    accentHex: '#38BDF8',
    abilities: [
      {
        key: 'luck',
        label: 'Pieza Luck',
        cooldownTurns: SKILL_COOLDOWNS.luck,
        requiresBall: true,
        tone: 'sky',
      },
    ],
  },
  kunigami_team_z: {
    skillName: 'Power Shot',
    shortDesc: 'Cañonazo que amaga recto para engañar al arquero y quiebra con curva salvaje.',
    colorClass: 'text-orange-300',
    accentHex: '#FB923C',
    abilities: [
      {
        key: 'powerShot',
        label: 'Power Shot',
        cooldownTurns: SKILL_COOLDOWNS.powerShot,
        requiresBall: true,
        tone: 'orange',
      },
    ],
  },
  bachira_team_z: {
    skillName: 'Monster Trance',
    shortDesc: 'Hace salir a Gagamaru, lo dribla avanzando 3 casillas y deja el arco abierto.',
    colorClass: 'text-emerald-300',
    accentHex: '#10B981',
    abilities: [
      {
        key: 'monsterTrance',
        label: 'Monster Trance',
        cooldownTurns: SKILL_COOLDOWNS.monsterTrance,
        requiresBall: false,
        tone: 'emerald',
      },
    ],
  },
  isagi: {
    skillName: 'Pieza Luck Avanzada',
    shortDesc: 'Pieza Luck táctica en área rival + disparo relámpago al ángulo.',
    colorClass: 'text-blue-300',
    accentHex: '#60A5FA',
    abilities: [
      {
        key: 'luck',
        label: 'Pieza Luck',
        cooldownTurns: SKILL_COOLDOWNS.luck,
        requiresBall: true,
        tone: 'sky',
      },
    ],
  },
  nagi: {
    skillName: 'Amague · Five Stage Volley',
    shortDesc: 'Amagar distrae al portero y Five Stage Volley encadena 4 amagues + remate al 5.º.',
    colorClass: 'text-amber-300',
    accentHex: '#FBBF24',
    abilities: [
      {
        key: 'nagiFeint',
        label: 'Amagar',
        cooldownTurns: SKILL_COOLDOWNS.nagiFeint,
        requiresBall: false,
        tone: 'amber',
      },
      {
        key: 'fiveStage',
        label: 'Five Stage Volley',
        cooldownTurns: SKILL_COOLDOWNS.fiveStage,
        requiresBall: true,
        tone: 'amber',
      },
    ],
  },
  reo_team_v: {
    skillName: 'Copia Imperfecta · Mi Tesoro',
    shortDesc: 'Copia Básico–Épico (~85%) al azar. Con Nagi Team V activa «Mi Tesoro».',
    colorClass: 'text-purple-300',
    accentHex: '#A855F7',
    abilities: [
      {
        key: 'reoCopy',
        label: 'Copiar Básico–Épico (~85%)',
        cooldownTurns: SKILL_COOLDOWNS.reoCopy,
        requiresBall: false,
        tone: 'purple',
      },
    ],
  },
  barou_team_x: {
    skillName: 'Finta del Rey · Ojo de Cazador',
    shortDesc: 'Aura de chispas rojas, drible en zigzag, Finta del Rey y Ojo de Cazador con Aiku.',
    colorClass: 'text-rose-300',
    accentHex: '#EF4444',
    abilities: [
      {
        key: 'kingFeint',
        label: 'Finta del Rey',
        cooldownTurns: SKILL_COOLDOWNS.kingFeint,
        requiresBall: true,
        tone: 'rose',
      },
      {
        key: 'hunterEye',
        label: 'Ojo de Cazador (Aiku)',
        cooldownTurns: SKILL_COOLDOWNS.hunterEye,
        requiresBall: true,
        tone: 'emerald',
      },
    ],
  },
  itoshi_rin: {
    skillName: 'Ojo Destroyer',
    shortDesc: 'Aura de agua permanente + curva cerrada y agresiva muy difícil de atajar.',
    colorClass: 'text-cyan-300',
    accentHex: '#06B6D4',
    abilities: [
      {
        key: 'destroyerEye',
        label: 'Ojo Destroyer',
        cooldownTurns: SKILL_COOLDOWNS.destroyerEye,
        requiresBall: true,
        tone: 'cyan',
      },
    ],
  },
  yukimiya_sub20: {
    skillName: 'Gyro Shot Invertido',
    shortDesc: 'Apunta a un ángulo y la curva mítica quiebra violentamente al lado opuesto.',
    colorClass: 'text-fuchsia-300',
    accentHex: '#A855F7',
    abilities: [
      {
        key: 'gyroInverted',
        label: 'Gyro Shot Invertido',
        cooldownTurns: SKILL_COOLDOWNS.gyroInverted,
        requiresBall: true,
        tone: 'purple',
      },
    ],
  },
  reo_sub20: {
    skillName: 'Copiar (Camaleón)',
    shortDesc: 'Copia al azar cualquiera de todas las habilidades existentes al 100%.',
    colorClass: 'text-fuchsia-300',
    accentHex: '#9333EA',
    abilities: [
      {
        key: 'reoCopy',
        label: 'Copiar habilidad al azar',
        cooldownTurns: SKILL_COOLDOWNS.reoCopy,
        requiresBall: false,
        tone: 'purple',
      },
    ],
  },
  rin_sub20: {
    skillName: 'Ojo Destroyer · Modo Destroyer',
    shortDesc: 'Aura de agua, Ojo Destroyer y Modo Destroyer con curva extensa y letal.',
    colorClass: 'text-teal-300',
    accentHex: '#14B8A6',
    abilities: [
      {
        key: 'destroyerEye',
        label: 'Ojo Destroyer',
        cooldownTurns: SKILL_COOLDOWNS.destroyerEye,
        requiresBall: true,
        tone: 'cyan',
      },
      {
        key: 'modoDestroyer',
        label: 'Modo Destroyer',
        cooldownTurns: SKILL_COOLDOWNS.modoDestroyer,
        requiresBall: true,
        tone: 'teal',
      },
    ],
  },
  barou_sanrio: {
    skillName: 'Finta del Rey · Ojo de Cazador Sanrio',
    shortDesc: 'Chispas rojas míticas, drible en zigzag, Finta del Rey y Ojo de Cazador con Aiku.',
    colorClass: 'text-rose-300',
    accentHex: '#E11D48',
    abilities: [
      {
        key: 'kingFeint',
        label: 'Finta del Rey',
        cooldownTurns: SKILL_COOLDOWNS.kingFeint,
        requiresBall: true,
        tone: 'rose',
      },
      {
        key: 'hunterEye',
        label: 'Ojo de Cazador (Aiku)',
        cooldownTurns: SKILL_COOLDOWNS.hunterEye,
        requiresBall: true,
        tone: 'emerald',
      },
    ],
  },
};

type CopyableSkillEntry = {
  plushieId: PlushieId;
  skillKey: MatchSkillKey;
  label: string;
};

const BASIC_TO_EPIC_COPY_POOL: CopyableSkillEntry[] = [
  { plushieId: 'isagi_team_z', skillKey: 'luck', label: 'Pieza Luck (Isagi)' },
  { plushieId: 'kunigami_team_z', skillKey: 'powerShot', label: 'Power Shot (Kunigami)' },
  { plushieId: 'bachira_team_z', skillKey: 'monsterTrance', label: 'Monster Trance (Bachira)' },
  { plushieId: 'nagi', skillKey: 'nagiFeint', label: 'Amagar (Nagi)' },
  { plushieId: 'nagi', skillKey: 'fiveStage', label: 'Five Stage Volley (Nagi)' },
  { plushieId: 'barou_team_x', skillKey: 'kingFeint', label: 'Finta del Rey (Barou)' },
  { plushieId: 'barou_team_x', skillKey: 'hunterEye', label: 'Ojo de Cazador (Barou + Aiku)' },
];

const ALL_COPY_POOL: CopyableSkillEntry[] = [
  ...BASIC_TO_EPIC_COPY_POOL,
  { plushieId: 'itoshi_rin', skillKey: 'destroyerEye', label: 'Ojo Destroyer (Rin)' },
  { plushieId: 'yukimiya_sub20', skillKey: 'gyroInverted', label: 'Gyro Shot Invertido (Yukimiya)' },
  { plushieId: 'rin_sub20', skillKey: 'modoDestroyer', label: 'Modo Destroyer (Rin Sub20)' },
];

function getRarityOrder(rarity: Rarity): number {
  if (rarity === Rarity.MITICO) return 5;
  if (rarity === Rarity.LEGENDARIO) return 4;
  if (rarity === Rarity.EPICO) return 3;
  if (rarity === Rarity.COMUN) return 2;
  return 1;
}

function isBarouPlushie(id: PlushieId): boolean {
  return id === 'barou_team_x' || id === 'barou_sanrio';
}

function isRinPlushie(id: PlushieId): boolean {
  return id === 'itoshi_rin' || id === 'rin_sub20';
}

function isIsagiPlushie(id: PlushieId): boolean {
  return id === 'isagi_team_z' || id === 'isagi';
}

function cellCenter(col: number, row: number): { x: number; y: number } {
  return {
    x: PITCH_X + (col + 0.5) * CELL_W,
    y: PITCH_Y + (row + 0.5) * CELL_H,
  };
}

function goalZoneY(zone: GoalZone): number {
  if (zone === 'TOP') return PITCH_Y + 2.4 * CELL_H;
  if (zone === 'BOT') return PITCH_Y + 4.6 * CELL_H;
  return PITCH_Y + 3.5 * CELL_H;
}

function buildZigzagDribblePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { pathD: string; sparks: Array<{ x: number; y: number }> } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const amp = 26;

  const pts = [
    { x: x1 + dx * 0.22 + nx * amp, y: y1 + dy * 0.22 + ny * amp },
    { x: x1 + dx * 0.48 - nx * amp, y: y1 + dy * 0.48 - ny * amp },
    { x: x1 + dx * 0.74 + nx * amp, y: y1 + dy * 0.74 + ny * amp },
  ];

  const pathD = `M ${x1} ${y1} L ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y} L ${pts[2].x} ${pts[2].y} L ${x2} ${y2}`;
  return { pathD, sparks: [...pts, { x: x2, y: y2 }] };
}

function spawnAttackingLuckTile(players: TurnPlayer[]): { col: number; row: number } | null {
  const hasIsagi = players.some((p) => p.team === 'player' && isIsagiPlushie(p.plushieId));
  if (!hasIsagi) return null;
  const col = 7 + Math.floor(Math.random() * 4); // cols 7..10
  const row = 1 + Math.floor(Math.random() * 5); // rows 1..5
  return { col, row };
}

function tickPlayerCooldowns(
  players: TurnPlayer[],
  team: 'player' | 'rival',
  clearShield = false
): TurnPlayer[] {
  return players.map((p) => {
    if (p.team !== team) return p;
    const nextCd: Partial<Record<MatchSkillKey, number>> = {};
    (Object.keys(p.skillCooldowns) as MatchSkillKey[]).forEach((k) => {
      const val = p.skillCooldowns[k] ?? 0;
      if (val > 1) nextCd[k] = val - 1;
    });
    return {
      ...p,
      skillCooldowns: nextCd,
      stunTurns: Math.max(0, p.stunTurns - 1),
      shielded: clearShield ? false : p.shielded,
    };
  });
}

function setPlayerCooldown(
  players: TurnPlayer[],
  uid: string,
  key: MatchSkillKey
): TurnPlayer[] {
  return players.map((p) =>
    p.uid === uid
      ? {
          ...p,
          skillCooldowns: {
            ...p.skillCooldowns,
            [key]: SKILL_COOLDOWNS[key],
          },
        }
      : p
  );
}

function generateRandomRivalSquad(): RivalSquad {
  const pool = [...PLUSHIE_LIST].map((p) => p.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const teamName = RIVAL_TEAM_NAMES[Math.floor(Math.random() * RIVAL_TEAM_NAMES.length)];
  return {
    teamName,
    members: pool.slice(0, MAX_LINEUP),
  };
}

function buildFormation(activeLineup: PlushieId[], activeRival: RivalSquad): TurnPlayer[] {
  const pSlots = [
    { col: 4, row: 3 },
    { col: 3, row: 1 },
    { col: 3, row: 5 },
    { col: 2, row: 2 },
    { col: 2, row: 4 },
  ];
  const rSlots = [
    { col: 7, row: 3 },
    { col: 8, row: 1 },
    { col: 8, row: 5 },
    { col: 9, row: 2 },
    { col: 9, row: 4 },
  ];

  const pPlayers: TurnPlayer[] = activeLineup.map((pid, idx) => ({
    uid: `p-${idx}`,
    plushieId: pid,
    team: 'player',
    col: pSlots[idx].col,
    row: pSlots[idx].row,
    homeCol: pSlots[idx].col,
    homeRow: pSlots[idx].row,
    skillCooldowns: {},
    stunTurns: 0,
    shielded: false,
  }));

  const rPlayers: TurnPlayer[] = activeRival.members.map((pid, idx) => ({
    uid: `r-${idx}`,
    plushieId: pid,
    team: 'rival',
    col: rSlots[idx].col,
    row: rSlots[idx].row,
    homeCol: rSlots[idx].col,
    homeRow: rSlots[idx].row,
    skillCooldowns: {},
    stunTurns: 0,
    shielded: false,
  }));

  return [...pPlayers, ...rPlayers];
}

function resetPositionsForKickoff(
  players: TurnPlayer[],
  kickoffTo: 'player' | 'rival'
): { players: TurnPlayer[]; ballOwnerUid: string; ballCol: number; ballRow: number } {
  const nextPlayers = players.map((p) => ({
    ...p,
    col: p.homeCol,
    row: p.homeRow,
    stunTurns: 0,
    shielded: false,
  }));
  const starter = nextPlayers.find((p) => p.team === kickoffTo) ?? nextPlayers[0];
  return {
    players: nextPlayers,
    ballOwnerUid: starter.uid,
    ballCol: starter.col,
    ballRow: starter.row,
  };
}

export const MatchArena: React.FC<MatchArenaProps> = ({
  progress,
  onMatchComplete,
  onGoToRoulette,
}) => {
  const unlockedList = useMemo(
    () => PLUSHIE_LIST.filter((p) => (progress.collection[p.id]?.totalObtained ?? 0) > 0),
    [progress.collection]
  );

  const [lineup, setLineup] = useState<PlushieId[]>(() => {
    const sorted = [...unlockedList].sort(
      (a, b) => getRarityOrder(b.rarity) - getRarityOrder(a.rarity)
    );
    return sorted.slice(0, MAX_LINEUP).map((p) => p.id);
  });

  useEffect(() => {
    setLineup((prev) => {
      const valid = prev.filter((id) => (progress.collection[id]?.totalObtained ?? 0) > 0);
      if (valid.length > 0) return valid.slice(0, MAX_LINEUP);
      const sorted = [...unlockedList].sort(
        (a, b) => getRarityOrder(b.rarity) - getRarityOrder(a.rarity)
      );
      return sorted.slice(0, MAX_LINEUP).map((p) => p.id);
    });
  }, [progress.collection, unlockedList]);

  const [rival, setRival] = useState<RivalSquad>(() => generateRandomRivalSquad());
  const [phase, setPhase] = useState<MatchPhase>('PRE_MATCH');
  const [match, setMatch] = useState<MatchTurnState | null>(null);
  const [ballAnim, setBallAnim] = useState<BallAnimState | null>(null);
  const [lastReward, setLastReward] = useState<{
    playerScore: number;
    rivalScore: number;
    coins: number;
    supreme: number;
  } | null>(null);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const teamZMembers = CHEMICAL_REACTIONS[0].members;
  const hasLineupTeamZBoost = lineup.filter((id) => teamZMembers.includes(id)).length >= 2;
  const hasTeamVMiTesoro = lineup.includes('reo_team_v') && lineup.includes('nagi');
  const hasSupremeBonus = lineup.some((id) => {
    const r = PLUSHIES[id].rarity;
    return r === Rarity.EPICO || r === Rarity.LEGENDARIO || r === Rarity.MITICO;
  });

  const toggleLineupMember = (id: PlushieId) => {
    if (phase !== 'PRE_MATCH') return;
    setLineup((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_LINEUP) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const finishMatchWith = useCallback(
    (playerScore: number, rivalScore: number) => {
      const won = playerScore > rivalScore;
      const draw = playerScore === rivalScore;
      const coinsEarned = won ? 85 : draw ? 40 : 15;
      const supremeEarned = hasSupremeBonus ? (won ? 10 : draw ? 5 : 0) : 0;

      setLastReward({
        playerScore,
        rivalScore,
        coins: coinsEarned,
        supreme: supremeEarned,
      });
      setPhase('FINISHED');

      if (won) {
        soundEngine.playGoalCheer();
      } else if (draw) {
        soundEngine.playCommonWin();
      } else {
        soundEngine.playSaveThud();
      }

      onMatchComplete({
        won,
        draw,
        coinsEarned,
        supremeEarned,
      });
    },
    [hasSupremeBonus, onMatchComplete]
  );

  const handleStartMatch = () => {
    if (lineup.length === 0) return;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const initialPlayers = buildFormation(lineup, rival);
    const starter = initialPlayers.find((p) => p.team === 'player') ?? initialPlayers[0];
    const luckTile = spawnAttackingLuckTile(initialPlayers);

    setLastReward(null);
    setBallAnim(null);
    setMatch({
      round: 1,
      maxRounds: MAX_ROUNDS,
      turnOwner: 'PLAYER',
      subStep: 'SELECT_MOVE',
      hasMovedThisTurn: false,
      players: initialPlayers,
      activePlayerUid: starter.uid,
      ballOwnerUid: starter.uid,
      ballCol: starter.col,
      ballRow: starter.row,
      playerScore: 0,
      rivalScore: 0,
      playerKeeperRow: 3,
      rivalKeeperRow: 3,
      rivalKeeperOut: false,
      keeperDistractedForTeam: null,
      aikuCol: null,
      aikuRow: null,
      luckTile,
      bannerText: `Turno 1/${MAX_ROUNDS}: Elige dónde mover a ${PLUSHIES[starter.plushieId].name} en la cancha 5v5.`,
      turnLog: ['Inicio del partido 5v5 por turnos. ¡Tu escuadra saca desde el mediocampo!'],
    });
    soundEngine.playKick(false);
    setPhase('PLAYING');
  };

  // Movement range: 3 tiles on the 12x7 pitch (4 with Team Z reaction)
  const getMoveTiles = useCallback(
    (state: MatchTurnState, actor: TurnPlayer): Array<{ col: number; row: number }> => {
      const range = actor.team === 'player' && hasLineupTeamZBoost ? 4 : 3;
      const occupied = new Set(
        state.players.filter((p) => p.uid !== actor.uid).map((p) => `${p.col},${p.row}`)
      );
      const tiles: Array<{ col: number; row: number }> = [];
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const dist = Math.abs(c - actor.col) + Math.abs(r - actor.row);
          if (dist >= 1 && dist <= range && !occupied.has(`${c},${r}`)) {
            tiles.push({ col: c, row: r });
          }
        }
      }
      return tiles;
    },
    [hasLineupTeamZBoost]
  );

  const getDribbleTiles = useCallback(
    (state: MatchTurnState, actor: TurnPlayer, range = 2): Array<{ col: number; row: number }> => {
      const occupied = new Set(
        state.players.filter((p) => p.uid !== actor.uid).map((p) => `${p.col},${p.row}`)
      );
      const tiles: Array<{ col: number; row: number }> = [];
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const dist = Math.abs(c - actor.col) + Math.abs(r - actor.row);
          if (dist >= 1 && dist <= range && !occupied.has(`${c},${r}`)) {
            tiles.push({ col: c, row: r });
          }
        }
      }
      return tiles;
    },
    []
  );

  const triggerRivalTurn = useCallback(
    (stateAfterPlayer: MatchTurnState) => {
      setMatch({
        ...stateAfterPlayer,
        turnOwner: 'RIVAL',
        bannerText: `Turno Rival (${rival.teamName}) preparando jugada...`,
      });

      scheduleTimeout(() => {
        setMatch((curr) => {
          if (!curr) return curr;

          const tickedPlayers = tickPlayerCooldowns(curr.players, 'rival', false);
          const rivals = tickedPlayers.filter((p) => p.team === 'rival' && p.stunTurns <= 0);
          const owner = tickedPlayers.find((p) => p.uid === curr.ballOwnerUid) ?? null;

          let rActor = rivals.find((r) => r.uid === owner?.uid);
          if (!rActor) {
            const sortedRivals = [
              ...(rivals.length > 0 ? rivals : tickedPlayers.filter((p) => p.team === 'rival')),
            ].sort(
              (a, b) =>
                Math.abs(a.col - curr.ballCol) +
                Math.abs(a.row - curr.ballRow) -
                (Math.abs(b.col - curr.ballCol) + Math.abs(b.row - curr.ballRow))
            );
            rActor = sortedRivals[0];
          }

          if (!rActor) {
            const nextRound = curr.round + 1;
            if (nextRound > curr.maxRounds) {
              scheduleTimeout(() => finishMatchWith(curr.playerScore, curr.rivalScore), 400);
              return curr;
            }
            const nextPlayer = tickedPlayers.find((p) => p.team === 'player') ?? tickedPlayers[0];
            return {
              ...curr,
              round: nextRound,
              turnOwner: 'PLAYER',
              subStep: 'SELECT_MOVE',
              hasMovedThisTurn: false,
              players: tickPlayerCooldowns(tickedPlayers, 'player', true),
              activePlayerUid: nextPlayer.uid,
              bannerText: `Turno ${nextRound}/${curr.maxRounds}: Todos los rivales aturdidos. ¡Tu turno!`,
              turnLog: [`Ronda ${curr.round}: Rivales aturdidos pierden el turno.`, ...curr.turnLog].slice(
                0,
                10
              ),
            };
          }

          const occupied = new Set(
            tickedPlayers.filter((p) => p.uid !== rActor!.uid).map((p) => `${p.col},${p.row}`)
          );
          let nextPlayers = [...tickedPlayers];
          let nextBallOwner = curr.ballOwnerUid;
          let nextBallCol = curr.ballCol;
          let nextBallRow = curr.ballRow;
          let nextPlayerScore = curr.playerScore;
          let nextRivalScore = curr.rivalScore;
          let nextPlayerKeeperRow = curr.playerKeeperRow;
          let logMsg = '';

          const rName = PLUSHIES[rActor.plushieId].name;

          if (owner && owner.uid === rActor.uid) {
            const startCol = rActor.col;
            const startRow = rActor.row;
            let bestCol = rActor.col;
            let bestRow = rActor.row;
            const candidates = [
              { col: Math.max(1, rActor.col - 3), row: rActor.row },
              { col: Math.max(1, rActor.col - 2), row: 3 },
              { col: Math.max(1, rActor.col - 2), row: Math.max(0, rActor.row - 1) },
              { col: Math.max(1, rActor.col - 2), row: Math.min(ROWS - 1, rActor.row + 1) },
              { col: Math.max(1, rActor.col - 1), row: rActor.row },
            ];
            for (const c of candidates) {
              if (!occupied.has(`${c.col},${c.row}`)) {
                bestCol = c.col;
                bestRow = c.row;
                break;
              }
            }

            nextPlayers = nextPlayers.map((p) =>
              p.uid === rActor!.uid ? { ...p, col: bestCol, row: bestRow, shielded: false } : p
            );
            nextBallCol = bestCol;
            nextBallRow = bestRow;

            if (bestCol <= 4) {
              const zones: GoalZone[] = ['TOP', 'MID', 'BOT'];
              const aimedZone = zones[Math.floor(Math.random() * zones.length)];
              const keeperGuessRow =
                Math.random() < 0.44
                  ? aimedZone === 'TOP'
                    ? 2
                    : aimedZone === 'BOT'
                      ? 4
                      : 3
                  : 3;
              nextPlayerKeeperRow = keeperGuessRow;

              const primarySkill = SKILL_META[rActor.plushieId].abilities.find(
                (a) => a.requiresBall && (rActor!.skillCooldowns[a.key] ?? 0) === 0
              );
              if (primarySkill) {
                nextPlayers = setPlayerCooldown(nextPlayers, rActor.uid, primarySkill.key);
              }

              const startPt = cellCenter(bestCol, bestRow);
              const targetY = goalZoneY(aimedZone);
              const ctrlX = (startPt.x + PITCH_X) / 2;
              const ctrlY = (startPt.y + targetY) / 2 + (aimedZone === 'TOP' ? 80 : -80);
              setBallAnim({
                x: PITCH_X + 10,
                y: targetY,
                pathD: `M ${startPt.x} ${startPt.y} Q ${ctrlX} ${ctrlY} ${PITCH_X + 10} ${targetY}`,
                color: SKILL_META[rActor.plushieId].accentHex,
                water: isRinPlushie(rActor.plushieId),
                sparks: isBarouPlushie(rActor.plushieId)
                  ? [{ x: ctrlX, y: (startPt.y + targetY) / 2 }]
                  : undefined,
              });
              scheduleTimeout(() => setBallAnim(null), 650);

              const baseGoalChance =
                (bestCol <= 2 ? 0.62 : bestCol === 3 ? 0.48 : 0.34) + (primarySkill ? 0.14 : 0);
              const scored = Math.random() < baseGoalChance;

              if (scored) {
                nextRivalScore += 1;
                soundEngine.playSaveThud();
                const ko = resetPositionsForKickoff(nextPlayers, 'player');
                nextPlayers = ko.players;
                nextBallOwner = ko.ballOwnerUid;
                nextBallCol = ko.ballCol;
                nextBallRow = ko.ballRow;
                logMsg = `${rName} avanzó y marcó gol con ${
                  primarySkill ? primarySkill.label : 'un disparo colocado'
                }.`;
              } else {
                soundEngine.playCommonWin();
                const keeperPassTarget =
                  nextPlayers.find((p) => p.team === 'player') ?? nextPlayers[0];
                nextBallOwner = keeperPassTarget.uid;
                nextBallCol = keeperPassTarget.col;
                nextBallRow = keeperPassTarget.row;
                logMsg = `¡Gagamaru detuvo el disparo de ${rName} y despejó a tu equipo!`;
              }
            } else {
              const forwardMate = nextPlayers.find(
                (p) => p.team === 'rival' && p.uid !== rActor!.uid && p.col < bestCol
              );
              const canDribble = (rActor.skillCooldowns.dribble ?? 0) === 0;
              if (forwardMate && (!canDribble || Math.random() < 0.55)) {
                const sPt = cellCenter(bestCol, bestRow);
                const ePt = cellCenter(forwardMate.col, forwardMate.row);
                setBallAnim({
                  x: ePt.x,
                  y: ePt.y,
                  pathD: `M ${sPt.x} ${sPt.y} L ${ePt.x} ${ePt.y}`,
                  color: '#FB7185',
                });
                scheduleTimeout(() => setBallAnim(null), 500);
                nextBallOwner = forwardMate.uid;
                nextBallCol = forwardMate.col;
                nextBallRow = forwardMate.row;
                soundEngine.playKick(false);
                logMsg = `${rName} avanzó y pasó el balón a ${PLUSHIES[forwardMate.plushieId].name}.`;
              } else if (canDribble) {
                nextPlayers = setPlayerCooldown(nextPlayers, rActor.uid, 'dribble').map((p) =>
                  p.uid === rActor!.uid ? { ...p, shielded: true } : p
                );
                if (isBarouPlushie(rActor.plushieId)) {
                  const sPt = cellCenter(startCol, startRow);
                  const ePt = cellCenter(bestCol, bestRow);
                  const zigzag = buildZigzagDribblePath(sPt.x, sPt.y, ePt.x, ePt.y);
                  setBallAnim({
                    x: ePt.x,
                    y: ePt.y,
                    pathD: zigzag.pathD,
                    color: '#EF4444',
                    sparks: zigzag.sparks,
                  });
                  scheduleTimeout(() => setBallAnim(null), 550);
                  soundEngine.playFeint();
                  logMsg = `${rName} ejecutó un drible en zigzag con chispas rojas hacia (${bestCol + 1}, ${bestRow + 1}).`;
                } else {
                  soundEngine.playFeint();
                  logMsg = `${rName} dribleó hacia (${bestCol + 1}, ${bestRow + 1}).`;
                }
              } else {
                soundEngine.playCoinTap();
                logMsg = `${rName} avanzó con el balón hasta (${bestCol + 1}, ${bestRow + 1}).`;
              }
            }
          } else {
            const pCarrier = nextPlayers.find((p) => p.uid === nextBallOwner);
            const targetCol = pCarrier ? pCarrier.col : nextBallCol;
            const targetRow = pCarrier ? pCarrier.row : nextBallRow;

            const stepCol =
              rActor.col > targetCol
                ? Math.max(0, rActor.col - 2)
                : rActor.col < targetCol
                  ? Math.min(COLS - 1, rActor.col + 2)
                  : rActor.col;
            const stepRow =
              rActor.row > targetRow
                ? rActor.row - 1
                : rActor.row < targetRow
                  ? rActor.row + 1
                  : rActor.row;

            let moveC = rActor.col;
            let moveR = rActor.row;
            for (const c of [
              { col: stepCol, row: stepRow },
              { col: stepCol, row: rActor.row },
              { col: rActor.col, row: stepRow },
            ]) {
              if (!occupied.has(`${c.col},${c.row}`)) {
                moveC = c.col;
                moveR = c.row;
                break;
              }
            }

            nextPlayers = nextPlayers.map((p) =>
              p.uid === rActor!.uid ? { ...p, col: moveC, row: moveR } : p
            );

            const distAfter = pCarrier
              ? Math.abs(moveC - pCarrier.col) + Math.abs(moveR - pCarrier.row)
              : 99;

            if (pCarrier && distAfter <= 1) {
              const stealProb = pCarrier.shielded ? 0.14 : 0.4;
              if (Math.random() < stealProb) {
                nextBallOwner = rActor.uid;
                nextBallCol = moveC;
                nextBallRow = moveR;
                soundEngine.playCoinTap();
                logMsg = `${rName} presionó y robó el balón a ${PLUSHIES[pCarrier.plushieId].name}.`;
              } else {
                soundEngine.playFeint();
                logMsg = pCarrier.shielded
                  ? `${rName} intentó robar, pero ${PLUSHIES[pCarrier.plushieId].name} protegió el balón.`
                  : `${rName} cerró espacios sobre ${PLUSHIES[pCarrier.plushieId].name}.`;
              }
            } else {
              logMsg = `${rName} se reposicionó en (${moveC + 1}, ${moveR + 1}).`;
            }
          }

          const nextRound = curr.round + 1;
          if (nextRound > curr.maxRounds) {
            const finalState: MatchTurnState = {
              ...curr,
              players: nextPlayers,
              ballOwnerUid: nextBallOwner,
              ballCol: nextBallCol,
              ballRow: nextBallRow,
              playerScore: nextPlayerScore,
              rivalScore: nextRivalScore,
              playerKeeperRow: nextPlayerKeeperRow,
              bannerText: '¡Pitido final del partido 5v5!',
              turnLog: [logMsg, ...curr.turnLog].slice(0, 10),
            };
            scheduleTimeout(() => finishMatchWith(nextPlayerScore, nextRivalScore), 650);
            return finalState;
          }

          const refreshedPlayers = tickPlayerCooldowns(nextPlayers, 'player', true);
          const pBallOwner = refreshedPlayers.find(
            (p) => p.team === 'player' && p.uid === nextBallOwner
          );
          const nextActive =
            pBallOwner ??
            refreshedPlayers
              .filter((p) => p.team === 'player')
              .sort(
                (a, b) =>
                  Math.abs(a.col - nextBallCol) +
                  Math.abs(a.row - nextBallRow) -
                  (Math.abs(b.col - nextBallCol) + Math.abs(b.row - nextBallRow))
              )[0];

          const nextLuckTile = curr.luckTile ?? spawnAttackingLuckTile(refreshedPlayers);

          return {
            ...curr,
            round: nextRound,
            turnOwner: 'PLAYER',
            subStep: 'SELECT_MOVE',
            hasMovedThisTurn: false,
            players: refreshedPlayers,
            activePlayerUid: nextActive.uid,
            ballOwnerUid: nextBallOwner,
            ballCol: nextBallCol,
            ballRow: nextBallRow,
            playerScore: nextPlayerScore,
            rivalScore: nextRivalScore,
            playerKeeperRow: nextPlayerKeeperRow,
            rivalKeeperOut: false,
            keeperDistractedForTeam: null,
            aikuCol: null,
            aikuRow: null,
            luckTile: nextLuckTile,
            bannerText: `${logMsg} · Turno ${nextRound}/${curr.maxRounds}: Elige dónde mover a ${
              PLUSHIES[nextActive.plushieId].name
            }.`,
            turnLog: [logMsg, ...curr.turnLog].slice(0, 10),
          };
        });
      }, 700);
    },
    [finishMatchWith, rival.teamName, scheduleTimeout]
  );

  // Player Turn Controls
  const handleSelectActivePlayer = (uid: string) => {
    if (!match || match.turnOwner !== 'PLAYER' || match.hasMovedThisTurn) return;
    const target = match.players.find((p) => p.uid === uid && p.team === 'player');
    if (!target) return;
    soundEngine.playCoinTap();
    setMatch({
      ...match,
      activePlayerUid: target.uid,
      subStep: 'SELECT_MOVE',
      bannerText: `Seleccionaste a ${PLUSHIES[target.plushieId].name}. Elige casilla o quédate aquí para actuar.`,
    });
  };

  const handleMoveToTile = (col: number, row: number) => {
    if (!match || match.turnOwner !== 'PLAYER' || match.subStep !== 'SELECT_MOVE') return;
    const actor = match.players.find((p) => p.uid === match.activePlayerUid);
    if (!actor) return;

    const validMoves = getMoveTiles(match, actor);
    if (!validMoves.some((m) => m.col === col && m.row === row)) return;

    const actorCarriesBall = match.ballOwnerUid === actor.uid;
    const hitLuck =
      match.luckTile &&
      match.luckTile.col === col &&
      match.luckTile.row === row &&
      isIsagiPlushie(actor.plushieId);

    let nextPlayers = match.players.map((p) => (p.uid === actor.uid ? { ...p, col, row } : p));
    let nextBallOwner = match.ballOwnerUid;
    let nextBallCol = actorCarriesBall ? col : match.ballCol;
    let nextBallRow = actorCarriesBall ? row : match.ballRow;
    let nextLuck = match.luckTile;
    let msg = `${PLUSHIES[actor.plushieId].name} se movió a (${col + 1}, ${row + 1}).`;

    if (!nextBallOwner && col === match.ballCol && row === match.ballRow) {
      nextBallOwner = actor.uid;
      nextBallCol = col;
      nextBallRow = row;
      msg = `${PLUSHIES[actor.plushieId].name} recogió el balón en (${col + 1}, ${row + 1}).`;
    }

    if (hitLuck) {
      nextLuck = null;
      nextPlayers = nextPlayers.map((p) =>
        p.uid === actor.uid ? { ...p, shielded: true } : p
      );
      msg = `¡${PLUSHIES[actor.plushieId].name} tomó la Pieza Luck! Tiro relámpago potenciado listo.`;
    }

    soundEngine.playCoinTap();
    setMatch({
      ...match,
      players: nextPlayers,
      ballOwnerUid: nextBallOwner,
      ballCol: nextBallCol,
      ballRow: nextBallRow,
      luckTile: nextLuck,
      hasMovedThisTurn: true,
      subStep: 'SELECT_ACTION',
      bannerText: `${msg} Elige: Pasar, Driblear, Disparar o Habilidad.`,
    });
  };

  const handleStayAndAct = () => {
    if (!match || match.turnOwner !== 'PLAYER') return;
    setMatch({
      ...match,
      subStep: 'SELECT_ACTION',
      bannerText: 'Elige tu acción para este turno: Pasar, Driblear, Disparar o Habilidad.',
    });
  };

  const handleExecutePass = (targetUid: string) => {
    if (!match || match.turnOwner !== 'PLAYER') return;
    const actor = match.players.find((p) => p.uid === match.activePlayerUid);
    const receiver = match.players.find((p) => p.uid === targetUid && p.team === 'player');
    if (!actor || !receiver || match.ballOwnerUid !== actor.uid) return;

    const sPt = cellCenter(actor.col, actor.row);
    const ePt = cellCenter(receiver.col, receiver.row);
    setBallAnim({
      x: ePt.x,
      y: ePt.y,
      pathD: `M ${sPt.x} ${sPt.y} L ${ePt.x} ${ePt.y}`,
      color: '#60A5FA',
    });
    soundEngine.playKick(false);

    const logMsg = `${PLUSHIES[actor.plushieId].name} pasó el balón a ${PLUSHIES[receiver.plushieId].name}.`;
    const nextState: MatchTurnState = {
      ...match,
      turnOwner: 'ANIMATING',
      ballOwnerUid: receiver.uid,
      ballCol: receiver.col,
      ballRow: receiver.row,
      activePlayerUid: receiver.uid,
      bannerText: logMsg,
      turnLog: [logMsg, ...match.turnLog].slice(0, 10),
    };
    setMatch(nextState);

    scheduleTimeout(() => {
      setBallAnim(null);
      triggerRivalTurn(nextState);
    }, 520);
  };

  const handleExecuteDribbleTo = (col: number, row: number) => {
    if (!match || match.turnOwner !== 'PLAYER') return;
    const actor = match.players.find((p) => p.uid === match.activePlayerUid);
    if (!actor || match.ballOwnerUid !== actor.uid) return;
    if ((actor.skillCooldowns.dribble ?? 0) > 0) return;

    const isBarou = isBarouPlushie(actor.plushieId);
    const dribbleRange = isBarou ? 3 : 2;
    const valid = getDribbleTiles(match, actor, dribbleRange);
    if (!valid.some((t) => t.col === col && t.row === row)) return;

    soundEngine.playFeint();
    if (isBarou) {
      const sPt = cellCenter(actor.col, actor.row);
      const ePt = cellCenter(col, row);
      const zigzag = buildZigzagDribblePath(sPt.x, sPt.y, ePt.x, ePt.y);
      setBallAnim({
        x: ePt.x,
        y: ePt.y,
        pathD: zigzag.pathD,
        color: '#EF4444',
        sparks: zigzag.sparks,
      });
    }

    const stunRadius = isBarou ? 2 : 1;
    const nextPlayers = setPlayerCooldown(match.players, actor.uid, 'dribble').map((p) => {
      if (p.uid === actor.uid) {
        return { ...p, col, row, shielded: true };
      }
      if (p.team === 'rival' && Math.abs(p.col - col) + Math.abs(p.row - row) <= stunRadius) {
        return { ...p, stunTurns: 1 };
      }
      return p;
    });

    const logMsg = isBarou
      ? `${PLUSHIES[actor.plushieId].name} ejecutó Drible en Zigzag con chispas rojas hasta (${col + 1}, ${row + 1}).`
      : `${PLUSHIES[actor.plushieId].name} dribleó hasta (${col + 1}, ${row + 1}) protegiendo el balón.`;
    const nextState: MatchTurnState = {
      ...match,
      turnOwner: 'ANIMATING',
      players: nextPlayers,
      ballOwnerUid: actor.uid,
      ballCol: col,
      ballRow: row,
      bannerText: logMsg,
      turnLog: [logMsg, ...match.turnLog].slice(0, 10),
    };
    setMatch(nextState);

    scheduleTimeout(() => {
      setBallAnim(null);
      triggerRivalTurn(nextState);
    }, isBarou ? 580 : 500);
  };

  const resolvePlayerShot = (
    state: MatchTurnState,
    shooter: TurnPlayer,
    aimedZone: GoalZone,
    options: {
      skillUsed?: MatchSkillKey;
      effectPlushieId?: PlushieId;
      imperfect?: boolean;
      miTesoro?: boolean;
      aikuScreen?: boolean;
      playersOverride?: TurnPlayer[];
      customLogPrefix?: string;
    }
  ) => {
    const effectId = options.effectPlushieId ?? shooter.plushieId;
    const skillKey = options.skillUsed;
    const imperfect = Boolean(options.imperfect);
    const isMiTesoro = Boolean(options.miTesoro);

    // Inverted Gyro (Yukimiya): aiming TOP bends to BOT and aiming BOT bends to TOP!
    const effectiveZone: GoalZone =
      skillKey === 'gyroInverted'
        ? aimedZone === 'TOP'
          ? 'BOT'
          : aimedZone === 'BOT'
            ? 'TOP'
            : 'TOP'
        : aimedZone;

    const keeperZones: GoalZone[] = ['TOP', 'MID', 'BOT'];
    // Tricks Gagamaru onto the wrong/apparent side for Power Shot, Gyro, King Feint, Five Stage, etc.
    const keeperDiveZone: GoalZone =
      skillKey === 'gyroInverted' || skillKey === 'powerShot'
        ? aimedZone === 'MID'
          ? 'BOT'
          : aimedZone
        : skillKey === 'kingFeint' || state.keeperDistractedForTeam === 'player'
          ? effectiveZone === 'TOP'
            ? 'BOT'
            : 'TOP'
          : keeperZones[Math.floor(Math.random() * keeperZones.length)];

    const keeperRow = keeperDiveZone === 'TOP' ? 2 : keeperDiveZone === 'BOT' ? 4 : 3;

    const sPt = cellCenter(shooter.col, shooter.row);
    const endX = PITCH_X + PITCH_W - 10;
    const endY = goalZoneY(effectiveZone);

    let pathD = `M ${sPt.x} ${sPt.y} L ${endX} ${endY}`;
    let animColor = isMiTesoro ? '#FBBF24' : SKILL_META[effectId].accentHex;
    let sparks: Array<{ x: number; y: number }> | undefined;

    if (skillKey === 'powerShot') {
      const apparentY = goalZoneY(aimedZone === 'TOP' ? 'BOT' : 'TOP');
      const splitX = sPt.x + (endX - sPt.x) * 0.44;
      const splitY = sPt.y + (apparentY - sPt.y) * 0.44;
      const ctrlX = (splitX + endX) / 2;
      const ctrlY = (splitY + endY) / 2 + (effectiveZone === 'TOP' ? -95 : 95);
      pathD = `M ${sPt.x} ${sPt.y} L ${splitX} ${splitY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;
      sparks = [
        { x: splitX, y: splitY },
        { x: ctrlX, y: (splitY + endY) / 2 },
      ];
    } else if (
      skillKey === 'modoDestroyer' ||
      skillKey === 'destroyerEye' ||
      skillKey === 'gyroInverted' ||
      skillKey === 'kingFeint' ||
      skillKey === 'hunterEye' ||
      isRinPlushie(effectId) ||
      isBarouPlushie(effectId) ||
      effectId === 'yukimiya_sub20'
    ) {
      const bend =
        skillKey === 'modoDestroyer'
          ? 165
          : skillKey === 'destroyerEye'
            ? 125
            : skillKey === 'gyroInverted'
              ? 135
              : 95;
      const ctrlX = (sPt.x + endX) / 2;
      const ctrlY =
        skillKey === 'gyroInverted'
          ? goalZoneY(aimedZone) + (aimedZone === 'TOP' ? -110 : 110)
          : (sPt.y + endY) / 2 + (effectiveZone === 'TOP' ? bend : -bend);
      pathD = `M ${sPt.x} ${sPt.y} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;
      if (isBarouPlushie(effectId) || skillKey === 'kingFeint' || skillKey === 'hunterEye') {
        sparks = [
          { x: (sPt.x + ctrlX) / 2, y: (sPt.y + ctrlY) / 2 },
          { x: (ctrlX + endX) / 2, y: (ctrlY + endY) / 2 },
        ];
      }
    } else if (skillKey === 'luck') {
      animColor = '#FACC15';
      sparks = [
        { x: (sPt.x + endX) * 0.45, y: (sPt.y + endY) * 0.45 },
        { x: (sPt.x + endX) * 0.75, y: (sPt.y + endY) * 0.75 },
      ];
    }

    setBallAnim({
      x: endX,
      y: endY,
      pathD,
      color: animColor,
      sparks,
      water:
        skillKey === 'destroyerEye' ||
        skillKey === 'modoDestroyer' ||
        isRinPlushie(effectId),
    });
    soundEngine.playKick(Boolean(skillKey) || isMiTesoro);

    // Distance factor over 12 columns
    const colBonus = (shooter.col / (COLS - 1)) * 0.44;
    const skillBonus = isMiTesoro
      ? 0.44
      : skillKey === 'modoDestroyer' ||
          skillKey === 'fiveStage' ||
          skillKey === 'monsterTrance' ||
          skillKey === 'luck'
        ? imperfect
          ? 0.24
          : 0.36
        : skillKey
          ? imperfect
            ? 0.18
            : 0.28
          : 0.04;

    const keeperMatchPenalty =
      keeperDiveZone === effectiveZone &&
      !options.aikuScreen &&
      !isMiTesoro &&
      !state.rivalKeeperOut &&
      skillKey !== 'luck' &&
      skillKey !== 'monsterTrance'
        ? -0.22
        : 0.1;

    const aikuBonus = options.aikuScreen ? 0.18 : 0;
    const luckShieldBonus = shooter.shielded ? 0.14 : 0;
    const distractedBonus = state.keeperDistractedForTeam === 'player' ? 0.15 : 0;

    const goalProb = Math.min(
      0.96,
      Math.max(
        0.22,
        0.24 +
          colBonus +
          skillBonus +
          keeperMatchPenalty +
          aikuBonus +
          luckShieldBonus +
          distractedBonus
      )
    );
    const scored = Math.random() < goalProb;

    let nextPlayers = options.playersOverride ?? state.players;
    if (skillKey) {
      nextPlayers = setPlayerCooldown(nextPlayers, shooter.uid, skillKey);
    }

    let nextPlayerScore = state.playerScore;
    let nextBallOwner = state.ballOwnerUid;
    let nextBallCol = state.ballCol;
    let nextBallRow = state.ballRow;
    let logMsg = '';

    const skillLabel =
      skillKey === 'luck'
        ? 'Pieza Luck'
        : skillKey === 'powerShot'
          ? 'Power Shot'
          : skillKey === 'monsterTrance'
            ? 'Monster Trance'
            : skillKey === 'fiveStage'
              ? 'Five Stage Volley'
              : skillKey === 'kingFeint'
                ? 'Finta del Rey'
                : skillKey === 'hunterEye'
                  ? 'Ojo de Cazador'
                  : skillKey === 'destroyerEye'
                    ? 'Ojo Destroyer'
                    : skillKey === 'modoDestroyer'
                      ? 'Modo Destroyer'
                      : skillKey === 'gyroInverted'
                        ? 'Gyro Shot Invertido'
                        : null;

    if (scored) {
      nextPlayerScore += 1;
      const ko = resetPositionsForKickoff(nextPlayers, 'rival');
      nextPlayers = ko.players;
      nextBallOwner = ko.ballOwnerUid;
      nextBallCol = ko.ballCol;
      nextBallRow = ko.ballRow;
      logMsg = `${options.customLogPrefix ?? ''}${
        isMiTesoro
          ? '¡GOLAZO CON «MI TESORO»! Nagi remató tras la asistencia de Reo Team V.'
          : skillLabel
            ? `¡GOLAZO DE ${PLUSHIES[shooter.plushieId].name.toUpperCase()} CON ${skillLabel.toUpperCase()}!`
            : `¡GOLAZO DE ${PLUSHIES[shooter.plushieId].name.toUpperCase()}!`
      }`;
    } else {
      const rivalReceiver = nextPlayers.find((p) => p.team === 'rival') ?? nextPlayers[0];
      nextBallOwner = rivalReceiver.uid;
      nextBallCol = rivalReceiver.col;
      nextBallRow = rivalReceiver.row;
      logMsg = `${options.customLogPrefix ?? ''}¡Gagamaru Peluche atajó el disparo${
        skillLabel ? ` (${skillLabel})` : ''
      } de ${PLUSHIES[shooter.plushieId].name}!`;
    }

    const nextState: MatchTurnState = {
      ...state,
      turnOwner: 'ANIMATING',
      players: nextPlayers,
      playerScore: nextPlayerScore,
      rivalKeeperRow: keeperRow,
      aikuCol: options.aikuScreen ? 10 : null,
      aikuRow: options.aikuScreen ? 3 : null,
      luckTile: scored ? spawnAttackingLuckTile(nextPlayers) : state.luckTile,
      ballOwnerUid: nextBallOwner,
      ballCol: nextBallCol,
      ballRow: nextBallRow,
      bannerText: logMsg,
      turnLog: [logMsg, ...state.turnLog].slice(0, 10),
    };
    setMatch(nextState);

    scheduleTimeout(() => {
      if (scored) soundEngine.playGoalCheer();
      else soundEngine.playSaveThud();
      setBallAnim(null);
      triggerRivalTurn(nextState);
    }, 760);
  };

  const handleExecuteShoot = (zone: GoalZone) => {
    if (!match || match.turnOwner !== 'PLAYER') return;
    const actor = match.players.find((p) => p.uid === match.activePlayerUid);
    if (!actor || match.ballOwnerUid !== actor.uid) return;
    if (match.subStep === 'SELECT_GYRO_ZONE') {
      resolvePlayerShot(match, actor, zone, {
        skillUsed: 'gyroInverted',
        effectPlushieId: 'yukimiya_sub20',
      });
      return;
    }
    resolvePlayerShot(match, actor, zone, {});
  };

  const handleExecuteAbility = (abilityKey: MatchSkillKey) => {
    if (!match || match.turnOwner !== 'PLAYER') return;
    const actor = match.players.find((p) => p.uid === match.activePlayerUid);
    if (!actor) return;
    if ((actor.skillCooldowns[abilityKey] ?? 0) > 0) return;

    // 1) Química Team V: «Mi Tesoro»
    if (abilityKey === 'miTesoro') {
      const nagiMate = match.players.find(
        (p) => p.team === 'player' && p.plushieId === 'nagi'
      );
      const reoVMate = match.players.find(
        (p) => p.team === 'player' && p.plushieId === 'reo_team_v'
      );
      if (!nagiMate || !reoVMate) return;

      const nagiNextCol = Math.min(COLS - 2, nagiMate.col + 2);
      let updatedPlayers = setPlayerCooldown(match.players, reoVMate.uid, 'miTesoro');
      updatedPlayers = setPlayerCooldown(updatedPlayers, nagiMate.uid, 'miTesoro').map((p) =>
        p.uid === nagiMate.uid ? { ...p, col: nagiNextCol, shielded: true } : p
      );
      const updatedNagi = { ...nagiMate, col: nagiNextCol, shielded: true };
      const sPt = cellCenter(reoVMate.col, reoVMate.row);
      const mPt = cellCenter(nagiNextCol, nagiMate.row);
      setBallAnim({
        x: mPt.x,
        y: mPt.y,
        pathD: `M ${sPt.x} ${sPt.y} L ${mPt.x} ${mPt.y}`,
        color: '#A855F7',
      });
      soundEngine.playFeint();

      const midState: MatchTurnState = {
        ...match,
        turnOwner: 'ANIMATING',
        players: updatedPlayers,
        activePlayerUid: nagiMate.uid,
        bannerText: '¡MI TESORO! Reo Team V pasa a Nagi Team V para un remate imparable...',
      };
      setMatch(midState);

      scheduleTimeout(() => {
        resolvePlayerShot(midState, updatedNagi, 'TOP', {
          skillUsed: 'miTesoro',
          effectPlushieId: 'nagi',
          miTesoro: true,
          playersOverride: updatedPlayers,
        });
      }, 450);
      return;
    }

    // 2) Reo Copycat (Sub20 = full pool, Team V = Básico-Épico ~85%)
    let effectivePlushieId: PlushieId = actor.plushieId;
    let effectiveSkillKey: MatchSkillKey = abilityKey;
    let cooldownTargetKey: MatchSkillKey = abilityKey;
    let prefix = '';
    const isReoV = actor.plushieId === 'reo_team_v';
    const isReoSub20 = actor.plushieId === 'reo_sub20';

    if (abilityKey === 'reoCopy' && (isReoV || isReoSub20)) {
      const pool = isReoV ? BASIC_TO_EPIC_COPY_POOL : ALL_COPY_POOL;
      const eligible =
        match.ballOwnerUid === actor.uid
          ? pool
          : pool.filter((item) => item.skillKey === 'monsterTrance' || item.skillKey === 'nagiFeint');
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      effectivePlushieId = picked.plushieId;
      effectiveSkillKey = picked.skillKey;
      cooldownTargetKey = 'reoCopy';
      prefix = isReoV
        ? `Reo Team V copió (~85%) «${picked.label}» — `
        : `Reo Sub20 copió «${picked.label}» — `;
    }

    // 3) Bachira's Monster Trance (rushes past defenders + pulls Gagamaru out)
    if (effectiveSkillKey === 'monsterTrance') {
      const targetCol = Math.min(COLS - 2, actor.col + 3);
      const targetRow = Math.min(ROWS - 2, Math.max(1, actor.row + (actor.row <= 3 ? 0 : -1)));
      const sPt = cellCenter(actor.col, actor.row);
      const ePt = cellCenter(targetCol, targetRow);
      const zigzag = buildZigzagDribblePath(sPt.x, sPt.y, ePt.x, ePt.y);

      const nextPlayers = setPlayerCooldown(match.players, actor.uid, cooldownTargetKey).map(
        (p) => {
          if (p.uid === actor.uid) {
            return { ...p, col: targetCol, row: targetRow, shielded: true };
          }
          if (
            p.team === 'rival' &&
            Math.abs(p.col - targetCol) + Math.abs(p.row - targetRow) <= 2
          ) {
            return { ...p, stunTurns: 1 };
          }
          return p;
        }
      );

      setBallAnim({
        x: ePt.x,
        y: ePt.y,
        pathD: zigzag.pathD,
        color: '#10B981',
        sparks: zigzag.sparks,
      });
      soundEngine.playFeint();

      const updatedActor = { ...actor, col: targetCol, row: targetRow, shielded: true };
      const logMsg = `${prefix}${PLUSHIES[actor.plushieId].name} activó Monster Trance y dribló a la salida de Gagamaru!`;

      const midState: MatchTurnState = {
        ...match,
        turnOwner: 'ANIMATING',
        players: nextPlayers,
        rivalKeeperOut: true,
        keeperDistractedForTeam: 'player',
        ballOwnerUid: match.ballOwnerUid === actor.uid ? actor.uid : match.ballOwnerUid,
        ballCol: match.ballOwnerUid === actor.uid ? targetCol : match.ballCol,
        ballRow: match.ballOwnerUid === actor.uid ? targetRow : match.ballRow,
        bannerText: logMsg,
        turnLog: [logMsg, ...match.turnLog].slice(0, 10),
      };
      setMatch(midState);

      if (match.ballOwnerUid === actor.uid && targetCol >= 6) {
        scheduleTimeout(() => {
          resolvePlayerShot(midState, updatedActor, targetRow <= 3 ? 'BOT' : 'TOP', {
            skillUsed: cooldownTargetKey,
            effectPlushieId: effectivePlushieId,
            imperfect: isReoV,
            playersOverride: nextPlayers,
            customLogPrefix: prefix,
          });
        }, 480);
      } else {
        scheduleTimeout(() => {
          setBallAnim(null);
          triggerRivalTurn(midState);
        }, 580);
      }
      return;
    }

    // 4) Nagi's "Amagar" (Feint): distracts keeper + stuns nearest defender
    if (effectiveSkillKey === 'nagiFeint') {
      const nextPlayers = setPlayerCooldown(match.players, actor.uid, cooldownTargetKey).map(
        (p) => {
          if (p.uid === actor.uid) return { ...p, shielded: true };
          if (
            p.team === 'rival' &&
            Math.abs(p.col - actor.col) + Math.abs(p.row - actor.row) <= 2
          ) {
            return { ...p, stunTurns: 1 };
          }
          return p;
        }
      );
      const baitRow = actor.row <= 3 ? 4 : 2;
      const logMsg = `${prefix}${PLUSHIES[actor.plushieId].name} ejecutó un Amague: Gagamaru cayó en el engaño y los rivales cercanos quedaron aturdidos.`;
      soundEngine.playFeint();
      const nextState: MatchTurnState = {
        ...match,
        turnOwner: 'ANIMATING',
        players: nextPlayers,
        rivalKeeperRow: baitRow,
        keeperDistractedForTeam: 'player',
        bannerText: logMsg,
        turnLog: [logMsg, ...match.turnLog].slice(0, 10),
      };
      setMatch(nextState);
      scheduleTimeout(() => triggerRivalTurn(nextState), 520);
      return;
    }

    // If actor doesn't hold the ball for a shooting skill, cannot fire directly
    if (match.ballOwnerUid !== actor.uid) return;

    // 5) Yukimiya's Gyro Shot Invertido (lets player pick TOP->BOT or BOT->TOP if direct Yukimiya)
    if (effectiveSkillKey === 'gyroInverted' && abilityKey !== 'reoCopy') {
      soundEngine.playCoinTap();
      setMatch({
        ...match,
        subStep: 'SELECT_GYRO_ZONE',
        bannerText:
          'Gyro Shot Invertido: elige Arriba para curvar a Abajo, o Abajo para curvar a Arriba.',
      });
      return;
    }

    // 6) Barou's Finta del Rey (fake shot -> sharp left shift -> distracts keeper -> curved red shot)
    if (effectiveSkillKey === 'kingFeint') {
      const nextCol = Math.min(COLS - 2, actor.col + 1);
      const nextRow = Math.max(1, actor.row - 1);
      const occupied = new Set(
        match.players.filter((p) => p.uid !== actor.uid).map((p) => `${p.col},${p.row}`)
      );
      const destCol = !occupied.has(`${nextCol},${nextRow}`) ? nextCol : actor.col;
      const destRow = !occupied.has(`${nextCol},${nextRow}`) ? nextRow : actor.row;

      const sPt = cellCenter(actor.col, actor.row);
      const mPt = cellCenter(destCol, destRow);
      setBallAnim({
        x: mPt.x,
        y: mPt.y,
        pathD: `M ${sPt.x} ${sPt.y} L ${mPt.x} ${mPt.y}`,
        color: '#EF4444',
        sparks: [{ x: mPt.x, y: mPt.y }],
      });
      soundEngine.playFeint();

      const movedActor = { ...actor, col: destCol, row: destRow, shielded: true };
      const nextPlayers = setPlayerCooldown(match.players, actor.uid, cooldownTargetKey).map(
        (p) => (p.uid === actor.uid ? movedActor : p)
      );

      const midState: MatchTurnState = {
        ...match,
        turnOwner: 'ANIMATING',
        players: nextPlayers,
        ballCol: destCol,
        ballRow: destRow,
        rivalKeeperRow: 2, // Keeper lured left/top
        keeperDistractedForTeam: 'player',
        bannerText: `${prefix}¡FINTA DEL REY! Amagó y dribló a la izquierda, distrayendo a Gagamaru...`,
      };
      setMatch(midState);

      scheduleTimeout(() => {
        resolvePlayerShot(midState, movedActor, 'BOT', {
          skillUsed: cooldownTargetKey,
          effectPlushieId: effectivePlushieId,
          imperfect: isReoV,
          playersOverride: nextPlayers,
          customLogPrefix: prefix,
        });
      }, 420);
      return;
    }

    // 7) Shooting Abilities (Pieza Luck, Power Shot, Five Stage Volley, Ojo de Cazador, Ojo Destroyer, Modo Destroyer, Copied Gyro)
    let nextPlayers = match.players;
    if (effectiveSkillKey === 'fiveStage' || effectiveSkillKey === 'modoDestroyer') {
      nextPlayers = match.players.map((p) =>
        p.team === 'rival' && Math.abs(p.col - actor.col) + Math.abs(p.row - actor.row) <= 2
          ? { ...p, stunTurns: 1 }
          : p
      );
    }

    const zones: GoalZone[] = ['TOP', 'BOT'];
    const bestZone = zones[Math.floor(Math.random() * zones.length)];
    const luckState =
      effectiveSkillKey === 'luck'
        ? {
            ...match,
            luckTile: { col: Math.min(COLS - 1, actor.col + 2), row: bestZone === 'TOP' ? 2 : 4 },
          }
        : match;

    resolvePlayerShot(luckState, actor, bestZone, {
      skillUsed: cooldownTargetKey,
      effectPlushieId: effectivePlushieId,
      imperfect: isReoV,
      aikuScreen: effectiveSkillKey === 'hunterEye',
      playersOverride: nextPlayers,
      customLogPrefix: prefix,
    });
  };

  // Defense actions when player does NOT hold the ball
  const handleTackleOrPress = (mode: 'TACKLE' | 'MARK') => {
    if (!match || match.turnOwner !== 'PLAYER') return;
    const actor = match.players.find((p) => p.uid === match.activePlayerUid);
    if (!actor) return;

    const rivalCarrier = match.players.find(
      (p) => p.team === 'rival' && p.uid === match.ballOwnerUid
    );
    const dist = rivalCarrier
      ? Math.abs(actor.col - rivalCarrier.col) + Math.abs(actor.row - rivalCarrier.row)
      : 99;

    if (mode === 'TACKLE' && rivalCarrier && dist <= 1) {
      const wonSteal = Math.random() < (hasLineupTeamZBoost ? 0.72 : 0.62);
      if (wonSteal) {
        soundEngine.playCoinTap();
        const logMsg = `¡${PLUSHIES[actor.plushieId].name} robó limpiamente el balón a ${PLUSHIES[rivalCarrier.plushieId].name}!`;
        const nextState: MatchTurnState = {
          ...match,
          turnOwner: 'ANIMATING',
          ballOwnerUid: actor.uid,
          ballCol: actor.col,
          ballRow: actor.row,
          bannerText: logMsg,
          turnLog: [logMsg, ...match.turnLog].slice(0, 10),
        };
        setMatch(nextState);
        scheduleTimeout(() => triggerRivalTurn(nextState), 520);
        return;
      }
      soundEngine.playSaveThud();
      const logMsg = `${PLUSHIES[actor.plushieId].name} intentó robar, pero ${PLUSHIES[rivalCarrier.plushieId].name} retuvo el balón.`;
      const nextState: MatchTurnState = {
        ...match,
        turnOwner: 'ANIMATING',
        bannerText: logMsg,
        turnLog: [logMsg, ...match.turnLog].slice(0, 10),
      };
      setMatch(nextState);
      scheduleTimeout(() => triggerRivalTurn(nextState), 520);
      return;
    }

    soundEngine.playFeint();
    const nextPlayers = match.players.map((p) =>
      p.uid === actor.uid ? { ...p, shielded: true } : p
    );
    const logMsg = `${PLUSHIES[actor.plushieId].name} cerró líneas de pase y marcó al rival.`;
    const nextState: MatchTurnState = {
      ...match,
      turnOwner: 'ANIMATING',
      players: nextPlayers,
      bannerText: logMsg,
      turnLog: [logMsg, ...match.turnLog].slice(0, 10),
    };
    setMatch(nextState);
    scheduleTimeout(() => triggerRivalTurn(nextState), 460);
  };

  const handleRerollRival = () => {
    const nextRival = generateRandomRivalSquad();
    setRival(nextRival);
    if (phase === 'FINISHED') {
      setPhase('PRE_MATCH');
      setLastReward(null);
    }
  };

  if (unlockedList.length === 0) {
    return (
      <section className="rounded-2xl bg-[#131E36] border border-white/10 py-16 px-6 text-center flex flex-col items-center">
        <Swords className="w-10 h-10 text-amber-400 mb-3" aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold text-white">
          Necesitas al menos 1 personaje para jugar Partidos
        </h2>
        <p className="mt-2 text-sm text-slate-400 max-w-md">
          Gira la ruleta para fichar a tus peluches, armar tu equipo de hasta 5 titulares y jugar
          partidos 5v5 por turnos.
        </p>
        <button
          type="button"
          onClick={onGoToRoulette}
          className="mt-6 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-sm font-bold transition-colors cursor-pointer"
        >
          Ir a la ruleta
        </button>
      </section>
    );
  }

  const activeActor =
    match?.players.find((p) => p.uid === match.activePlayerUid) ?? match?.players[0] ?? null;
  const activePlushie = activeActor ? PLUSHIES[activeActor.plushieId] : PLUSHIES[lineup[0]];
  const activeSkill = SKILL_META[activePlushie.id];
  const playerHasBall = Boolean(match && activeActor && match.ballOwnerUid === activeActor.uid);
  const rivalCarrier = match?.players.find(
    (p) => p.team === 'rival' && p.uid === match.ballOwnerUid
  );
  const canAdjacentTackle = Boolean(
    match &&
      activeActor &&
      rivalCarrier &&
      Math.abs(activeActor.col - rivalCarrier.col) + Math.abs(activeActor.row - rivalCarrier.row) <=
        1
  );

  const activeIsBarou = Boolean(activeActor && isBarouPlushie(activeActor.plushieId));
  const dribbleCd = activeActor?.skillCooldowns.dribble ?? 0;

  const activeAbilityList: AbilityButtonSpec[] =
    hasTeamVMiTesoro && (activePlushie.id === 'reo_team_v' || activePlushie.id === 'nagi')
      ? [
          ...activeSkill.abilities,
          {
            key: 'miTesoro',
            label: 'Mi Tesoro (Reo V + Nagi V)',
            cooldownTurns: SKILL_COOLDOWNS.miTesoro,
            requiresBall: false,
            tone: 'purple',
          },
        ]
      : activeSkill.abilities;

  const moveTiles =
    match && activeActor && match.turnOwner === 'PLAYER' && match.subStep === 'SELECT_MOVE'
      ? getMoveTiles(match, activeActor)
      : [];
  const dribbleTiles =
    match &&
    activeActor &&
    match.turnOwner === 'PLAYER' &&
    match.subStep === 'SELECT_DRIBBLE_TILE' &&
    dribbleCd === 0
      ? getDribbleTiles(match, activeActor, activeIsBarou ? 3 : 2)
      : [];

  const getToneButtonClasses = (tone: AbilityButtonSpec['tone']) => {
    if (tone === 'rose') return 'bg-rose-600 hover:bg-rose-500 text-white';
    if (tone === 'orange') return 'bg-orange-500 hover:bg-orange-400 text-slate-950';
    if (tone === 'emerald') return 'bg-emerald-500 hover:bg-emerald-400 text-slate-950';
    if (tone === 'cyan') return 'bg-cyan-400 hover:bg-cyan-300 text-slate-950';
    if (tone === 'teal') return 'bg-teal-400 hover:bg-teal-300 text-slate-950';
    if (tone === 'purple') return 'bg-purple-600 hover:bg-purple-500 text-white';
    if (tone === 'sky') return 'bg-sky-400 hover:bg-sky-300 text-slate-950';
    return 'bg-amber-500 hover:bg-amber-400 text-slate-950';
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Partidos 5v5 por Turnos
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Cancha ampliada 12×7 con todas las habilidades de Tiro Libre y enfriamiento por turnos
            para cada técnica.
          </p>
        </div>

        <div className="flex items-center gap-5 text-sm shrink-0">
          <div>
            <span className="text-slate-400">Victorias: </span>
            <strong className="font-mono tabular-nums text-emerald-400">
              {progress.matchWins}
            </strong>
          </div>
          <div>
            <span className="text-slate-400">Partidos: </span>
            <strong className="font-mono tabular-nums text-slate-200">
              {progress.matchPlayed}
            </strong>
          </div>
        </div>
      </div>

      {/* Match Scoreboard */}
      <div className="rounded-2xl bg-[#131E36] border border-white/10 p-5">
        <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
          <div className="md:col-span-4 flex flex-col items-start md:items-end text-left md:text-right">
            <span className="text-xs font-semibold text-emerald-300">Tu Equipo (Izquierda)</span>
            <h3 className="font-display text-lg font-extrabold text-white">
              Escuadra Egodex ({lineup.length}/{MAX_LINEUP})
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {lineup.map((id, idx) => {
                const uid = `p-${idx}`;
                const isSelected = phase === 'PLAYING' && match?.activePlayerUid === uid;
                return (
                  <button
                    key={`${id}-${idx}`}
                    type="button"
                    onClick={() => handleSelectActivePlayer(uid)}
                    className={`rounded-xl transition-transform ${
                      isSelected ? 'ring-2 ring-amber-400 scale-105 cursor-pointer' : 'cursor-pointer'
                    }`}
                    title={`Seleccionar a ${PLUSHIES[id].name}`}
                  >
                    <PlushieImage
                      plushie={PLUSHIES[id]}
                      sizeClass="w-9 h-9"
                      roundedClass="rounded-xl"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-3 flex flex-col items-center justify-center rounded-xl bg-[#0F182C] border border-white/10 py-3 px-4">
            <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
              {phase === 'PRE_MATCH'
                ? 'PREVIA TÁCTICA 5V5'
                : phase === 'FINISHED'
                  ? 'FINAL DEL PARTIDO'
                  : match?.turnOwner === 'RIVAL'
                    ? `TURNO RIVAL · ${match.round}/${match.maxRounds}`
                    : `TU TURNO · ${match?.round ?? 1}/${match?.maxRounds ?? MAX_ROUNDS}`}
            </span>
            <div className="mt-0.5 flex items-center gap-4 font-display text-4xl font-extrabold tabular-nums text-white">
              <span className="text-emerald-400">
                {phase === 'FINISHED' && lastReward
                  ? lastReward.playerScore
                  : match?.playerScore ?? 0}
              </span>
              <span className="text-slate-600 text-2xl">-</span>
              <span className="text-rose-400">
                {phase === 'FINISHED' && lastReward
                  ? lastReward.rivalScore
                  : match?.rivalScore ?? 0}
              </span>
            </div>
          </div>

          <div className="md:col-span-4 flex flex-col items-start text-left">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-rose-300">Rival al Azar (Derecha)</span>
              {phase !== 'PLAYING' && (
                <button
                  type="button"
                  onClick={handleRerollRival}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" aria-hidden="true" />
                  <span>Cambiar</span>
                </button>
              )}
            </div>
            <h3 className="font-display text-lg font-extrabold text-white">{rival.teamName}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {rival.members.map((id, idx) => (
                <PlushieImage
                  key={`${id}-${idx}`}
                  plushie={PLUSHIES[id]}
                  sizeClass="w-9 h-9"
                  roundedClass="rounded-xl"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* PRE-MATCH LINEUP BUILDER */}
      {phase === 'PRE_MATCH' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-2xl bg-[#131E36] border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>Elige hasta {MAX_LINEUP} titulares (5v5)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Cada personaje conserva sus habilidades de Tiro Libre con enfriamiento por turnos.
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartMatch}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Iniciar partido 5v5</span>
              </button>
            </div>

            {hasLineupTeamZBoost && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>
                  Reacción Química Team Z activa: alcance de movimiento +1 casilla y entradas más
                  efectivas.
                </span>
              </div>
            )}

            {hasTeamVMiTesoro && (
              <div className="rounded-xl bg-purple-500/15 border border-purple-400/40 px-4 py-2.5 text-xs text-purple-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-300 shrink-0" aria-hidden="true" />
                <span>
                  Reacción Química Team V activa: «Mi Tesoro» desbloqueada — Reo Team V pasa a Nagi
                  Team V y Nagi remata fuerte.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {unlockedList.map((plushie) => {
                const selected = lineup.includes(plushie.id);
                const meta = SKILL_META[plushie.id];

                return (
                  <button
                    key={plushie.id}
                    type="button"
                    onClick={() => toggleLineupMember(plushie.id)}
                    className={`text-left p-3 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                      selected
                        ? 'bg-[#1B2B4B] border-emerald-400/55'
                        : 'bg-[#0F182C] hover:bg-[#172440] border-white/10'
                    }`}
                  >
                    <PlushieImage
                      plushie={plushie}
                      sizeClass="w-12 h-12 shrink-0"
                      roundedClass="rounded-xl"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm text-white truncate">
                          {plushie.fullName}
                        </span>
                        {selected && (
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className={`text-xs font-semibold ${meta.colorClass}`}>{meta.skillName}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                        {meta.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#131E36] border border-white/10 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-rose-400" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-white">
                  Escuadra Rival 5v5: {rival.teamName}
                </h3>
              </div>

              <ul className="space-y-2.5">
                {rival.members.map((id, idx) => {
                  const plushie = PLUSHIES[id];
                  const meta = SKILL_META[id];
                  return (
                    <li
                      key={`${id}-${idx}`}
                      className="p-2.5 rounded-xl bg-[#0F182C] border border-white/10 flex items-center gap-3"
                    >
                      <PlushieImage
                        plushie={plushie}
                        sizeClass="w-10 h-10 shrink-0"
                        roundedClass="rounded-lg"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-xs font-bold text-white truncate">
                          {plushie.fullName}
                        </p>
                        <p className={`text-[11px] font-semibold ${meta.colorClass}`}>
                          {meta.skillName}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="rounded-2xl bg-[#131E36] border border-white/10 p-5 space-y-2 text-xs text-slate-300">
              <h3 className="font-display text-sm font-bold text-white">Reglas del 5v5 por Turnos</h3>
              <p>1. Cancha grande 12×7: mueve hasta 3 casillas por turno (4 con Team Z).</p>
              <p>
                2. Todas las técnicas de Tiro Libre y el drible tienen cooldown de 2 a 4 turnos para
                evitar spam.
              </p>
              <p>3. El partido dura {MAX_ROUNDS} rondas. ¡Usa la táctica y las químicas!</p>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <span>Premio Victoria</span>
                <span className="font-mono font-bold tabular-nums text-emerald-400">
                  +85 F {hasSupremeBonus ? '· +10 FS' : ''}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TURN-BASED TACTICAL 5v5 PITCH */}
      {phase === 'PLAYING' && match && activeActor && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Spacious 12x7 Interactive Pitch SVG */}
          <div className="xl:col-span-9 rounded-2xl bg-[#131E36] border border-white/10 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <PlushieImage
                  plushie={activePlushie}
                  sizeClass="w-10 h-10"
                  roundedClass="rounded-xl"
                />
                <div>
                  <p className="font-display text-sm font-bold text-white">
                    Jugador activo: {activePlushie.fullName}
                  </p>
                  <p className={`text-xs font-semibold ${activeSkill.colorClass}`}>
                    {activeSkill.skillName}
                  </p>
                </div>
              </div>

              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border ${
                  match.turnOwner === 'PLAYER'
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                    : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                }`}
              >
                {match.turnOwner === 'PLAYER'
                  ? match.subStep === 'SELECT_MOVE'
                    ? 'Paso 1: Elige movimiento'
                    : match.subStep === 'SELECT_PASS_TARGET'
                      ? 'Elige compañero para pasar'
                      : match.subStep === 'SELECT_DRIBBLE_TILE'
                        ? 'Elige casilla para driblear'
                        : match.subStep === 'SELECT_GYRO_ZONE'
                          ? 'Elige ángulo para Gyro Invertido'
                          : match.subStep === 'SELECT_SHOOT_ZONE'
                            ? 'Elige zona de la portería'
                            : 'Paso 2: Elige acción'
                  : 'Turno del rival...'}
              </span>
            </div>

            <div className="rounded-xl bg-[#0F182C] border border-white/10 px-4 py-2.5 text-xs font-medium text-amber-200">
              {match.bannerText}
            </div>

            {/* Interactive SVG Tactical Pitch (12x7, 1140x620) */}
            <div className="relative rounded-xl overflow-hidden border border-white/15 bg-[#0F5132] select-none">
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-auto block"
                role="img"
                aria-label="Campo táctico 5v5 por turnos"
              >
                <defs>
                  <radialGradient id="barou-red-spark-aura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.85" />
                    <stop offset="48%" stopColor="#EF4444" stopOpacity="0.58" />
                    <stop offset="80%" stopColor="#DC2626" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="rin-water-aura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.72" />
                    <stop offset="55%" stopColor="#06B6D4" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="mythic-purple-aura" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#D8B4FE" stopOpacity="0.65" />
                    <stop offset="60%" stopColor="#9333EA" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#9333EA" stopOpacity="0" />
                  </radialGradient>
                  {PLUSHIE_LIST.map((p) => (
                    <clipPath key={`clip-${p.id}`} id={`turn-clip-${p.id}`}>
                      <circle cx="0" cy="0" r="20" />
                    </clipPath>
                  ))}
                  <clipPath id="turn-clip-keeper">
                    <circle cx="0" cy="0" r="18" />
                  </clipPath>
                  <clipPath id="turn-clip-aiku">
                    <circle cx="0" cy="0" r="18" />
                  </clipPath>
                </defs>

                {/* Turf alternating stripes */}
                {Array.from({ length: COLS }).map((_, c) => (
                  <rect
                    key={`stripe-${c}`}
                    x={PITCH_X + c * CELL_W}
                    y={PITCH_Y}
                    width={CELL_W}
                    height={PITCH_H}
                    fill={c % 2 === 0 ? '#0F5132' : '#135D3A'}
                  />
                ))}

                {/* Outer pitch markings, center line, penalty boxes */}
                <rect
                  x={PITCH_X}
                  y={PITCH_Y}
                  width={PITCH_W}
                  height={PITCH_H}
                  fill="none"
                  stroke="rgba(255,255,255,0.45)"
                  strokeWidth="2.5"
                />
                <line
                  x1={SVG_W / 2}
                  y1={PITCH_Y}
                  x2={SVG_W / 2}
                  y2={PITCH_Y + PITCH_H}
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="2"
                />
                <circle
                  cx={SVG_W / 2}
                  cy={SVG_H / 2}
                  r="68"
                  fill="none"
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="2"
                />
                <circle cx={SVG_W / 2} cy={SVG_H / 2} r="4" fill="rgba(255,255,255,0.5)" />

                {/* Left Penalty Box */}
                <rect
                  x={PITCH_X}
                  y={PITCH_Y + CELL_H}
                  width={CELL_W * 2}
                  height={CELL_H * 5}
                  fill="none"
                  stroke="rgba(255,255,255,0.32)"
                  strokeWidth="2"
                />
                {/* Right Penalty Box */}
                <rect
                  x={PITCH_X + PITCH_W - CELL_W * 2}
                  y={PITCH_Y + CELL_H}
                  width={CELL_W * 2}
                  height={CELL_H * 5}
                  fill="none"
                  stroke="rgba(255,255,255,0.32)"
                  strokeWidth="2"
                />

                {/* Left Goal (Player defends) */}
                <rect
                  x={PITCH_X - 34}
                  y={PITCH_Y + 2 * CELL_H}
                  width="34"
                  height={CELL_H * 3}
                  fill="rgba(16,185,129,0.12)"
                  stroke="#F8FAFC"
                  strokeWidth="3"
                />

                {/* Right Goal (Rival defends) + clickable Shoot / Gyro Zones */}
                {(['TOP', 'MID', 'BOT'] as GoalZone[]).map((zone, zIdx) => {
                  const zy = PITCH_Y + (2 + zIdx) * CELL_H;
                  const isShootSelecting =
                    match.turnOwner === 'PLAYER' &&
                    (match.subStep === 'SELECT_SHOOT_ZONE' ||
                      match.subStep === 'SELECT_GYRO_ZONE');
                  const isGyro = match.subStep === 'SELECT_GYRO_ZONE';
                  return (
                    <g
                      key={zone}
                      onClick={() => isShootSelecting && handleExecuteShoot(zone)}
                      className={isShootSelecting ? 'cursor-pointer' : ''}
                    >
                      <rect
                        x={PITCH_X + PITCH_W}
                        y={zy}
                        width="44"
                        height={CELL_H}
                        fill={
                          isShootSelecting
                            ? isGyro
                              ? 'rgba(168,85,247,0.45)'
                              : 'rgba(245,158,11,0.42)'
                            : 'rgba(244,63,94,0.14)'
                        }
                        stroke={isShootSelecting ? (isGyro ? '#E879F9' : '#FBBF24') : '#F8FAFC'}
                        strokeWidth={isShootSelecting ? '2.5' : '2'}
                      />
                      {isShootSelecting && (
                        <text
                          x={PITCH_X + PITCH_W + 22}
                          y={zy + CELL_H / 2 + 4}
                          fill={isGyro ? '#F5D0FE' : '#FEF08A'}
                          fontSize="10"
                          fontWeight="800"
                          fontFamily="Outfit, sans-serif"
                          textAnchor="middle"
                        >
                          {zone === 'TOP' ? 'ARR' : zone === 'MID' ? 'CEN' : 'ABA'}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Grid Tiles (12x7 Move & Dribble targets) */}
                {Array.from({ length: COLS }).map((_, c) =>
                  Array.from({ length: ROWS }).map((__, r) => {
                    const isMoveTile = moveTiles.some((t) => t.col === c && t.row === r);
                    const isDribbleTile = dribbleTiles.some((t) => t.col === c && t.row === r);
                    const tx = PITCH_X + c * CELL_W;
                    const ty = PITCH_Y + r * CELL_H;
                    const isClickable = isMoveTile || isDribbleTile;

                    return (
                      <g
                        key={`cell-${c}-${r}`}
                        onClick={() => {
                          if (isMoveTile) handleMoveToTile(c, r);
                          else if (isDribbleTile) handleExecuteDribbleTo(c, r);
                        }}
                        className={isClickable ? 'cursor-pointer' : ''}
                      >
                        <rect
                          x={tx + 2}
                          y={ty + 2}
                          width={CELL_W - 4}
                          height={CELL_H - 4}
                          rx="6"
                          fill={
                            isDribbleTile
                              ? activeIsBarou
                                ? 'rgba(239,68,68,0.32)'
                                : 'rgba(34,211,238,0.28)'
                              : isMoveTile
                                ? 'rgba(52,211,153,0.22)'
                                : 'transparent'
                          }
                          stroke={
                            isDribbleTile
                              ? activeIsBarou
                                ? '#EF4444'
                                : '#22D3EE'
                              : isMoveTile
                                ? '#34D399'
                                : 'rgba(255,255,255,0.07)'
                          }
                          strokeWidth={isClickable ? '2' : '1'}
                          strokeDasharray={isClickable ? '5 3' : undefined}
                        />
                        {isClickable && (
                          <circle
                            cx={tx + CELL_W / 2}
                            cy={ty + CELL_H / 2}
                            r="5.5"
                            fill={
                              isDribbleTile
                                ? activeIsBarou
                                  ? '#FCA5A5'
                                  : '#22D3EE'
                                : '#34D399'
                            }
                            fillOpacity="0.9"
                          />
                        )}
                      </g>
                    );
                  })
                )}

                {/* Isagi's Jigsaw Puzzle "LUCK" Tile on Pitch */}
                {match.luckTile && (() => {
                  const lp = cellCenter(match.luckTile.col, match.luckTile.row);
                  return (
                    <g transform={`translate(${lp.x}, ${lp.y})`} pointerEvents="none">
                      <circle
                        cx="0"
                        cy="0"
                        r="21"
                        fill="rgba(250,204,21,0.22)"
                        stroke="#FACC15"
                        strokeWidth="1.8"
                        strokeDasharray="3 3"
                      />
                      <path
                        d="M -12 -12 L -3 -12 C -3 -17 3 -17 3 -12 L 12 -12 L 12 -3 C 17 -3 17 3 12 3 L 12 12 L 3 12 C 3 7 -3 7 -3 12 L -12 12 L -12 3 C -7 3 -7 -3 -12 -3 Z"
                        fill="#FACC15"
                        fillOpacity="0.92"
                        stroke="#0B1324"
                        strokeWidth="1.6"
                      />
                      <text
                        x="0"
                        y="2.5"
                        fill="#0B1324"
                        fontSize="7"
                        fontWeight="900"
                        fontFamily="Outfit, sans-serif"
                        textAnchor="middle"
                      >
                        LUCK
                      </text>
                    </g>
                  );
                })()}

                {/* Goalkeepers: Player (Left) & Rival Gagamaru (Right) */}
                {[
                  { x: PITCH_X + 16, row: match.playerKeeperRow, stroke: '#34D399', isOut: false },
                  {
                    x: match.rivalKeeperOut ? PITCH_X + PITCH_W - CELL_W * 1.4 : PITCH_X + PITCH_W - 16,
                    row: match.rivalKeeperRow,
                    stroke: '#FB7185',
                    isOut: match.rivalKeeperOut,
                  },
                ].map((gk, idx) => {
                  const gy = PITCH_Y + (gk.row + 0.5) * CELL_H;
                  return (
                    <g
                      key={`gk-${idx}`}
                      transform={`translate(${gk.x}, ${gy})`}
                      style={{ transition: 'transform 280ms ease-out' }}
                      pointerEvents="none"
                    >
                      <circle cx="0" cy="0" r="20" fill="#FFFFFF" stroke={gk.stroke} strokeWidth="2.5" />
                      <image
                        href={GAGAMARU_GOALKEEPER.imagePath}
                        x="-18"
                        y="-18"
                        width="36"
                        height="36"
                        clipPath="url(#turn-clip-keeper)"
                        preserveAspectRatio="xMidYMid meet"
                      />
                      {gk.isOut && (
                        <text
                          x="0"
                          y="-24"
                          fill="#FDE047"
                          fontSize="8"
                          fontWeight="900"
                          fontFamily="Outfit, sans-serif"
                          textAnchor="middle"
                        >
                          DRIBLADO
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Oliver Aiku vision block indicator */}
                {match.aikuCol !== null && match.aikuRow !== null && (() => {
                  const ap = cellCenter(match.aikuCol, match.aikuRow);
                  return (
                    <g transform={`translate(${ap.x}, ${ap.y})`} pointerEvents="none">
                      <circle cx="0" cy="0" r="20" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
                      <image
                        href={AIKU_DEFENDER.imagePath}
                        x="-18"
                        y="-18"
                        width="36"
                        height="36"
                        clipPath="url(#turn-clip-aiku)"
                        preserveAspectRatio="xMidYMid meet"
                      />
                    </g>
                  );
                })()}

                {/* 5v5 Players on Pitch */}
                {match.players.map((p) => {
                  const pos = cellCenter(p.col, p.row);
                  const plushie = PLUSHIES[p.plushieId];
                  const isBarou = isBarouPlushie(p.plushieId);
                  const isRin = isRinPlushie(p.plushieId);
                  const isMythicPurple =
                    p.plushieId === 'yukimiya_sub20' ||
                    p.plushieId === 'reo_sub20' ||
                    p.plushieId === 'reo_team_v';
                  const isActive = p.uid === match.activePlayerUid && match.turnOwner === 'PLAYER';
                  const isPassTarget =
                    match.turnOwner === 'PLAYER' &&
                    match.subStep === 'SELECT_PASS_TARGET' &&
                    p.team === 'player' &&
                    p.uid !== activeActor.uid;
                  const canSwitchTo =
                    match.turnOwner === 'PLAYER' &&
                    !match.hasMovedThisTurn &&
                    p.team === 'player' &&
                    p.uid !== activeActor.uid;

                  return (
                    <g
                      key={p.uid}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      style={{ transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                      onClick={() => {
                        if (isPassTarget) handleExecutePass(p.uid);
                        else if (canSwitchTo) handleSelectActivePlayer(p.uid);
                      }}
                      className={isPassTarget || canSwitchTo ? 'cursor-pointer' : ''}
                    >
                      {isBarou && (
                        <g pointerEvents="none">
                          <circle
                            cx="0"
                            cy="0"
                            r={p.shielded ? 37 : 32}
                            fill="url(#barou-red-spark-aura)"
                          />
                          <path
                            d="M -27 -11 L -21 -17 L -23 -7 M 27 -11 L 21 -17 L 23 -7 M -25 13 L -19 19 L -20 9 M 25 13 L 19 19 L 20 9"
                            fill="none"
                            stroke="#EF4444"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <circle cx="-28" cy="-2" r="2.4" fill="#FCA5A5" />
                          <circle cx="28" cy="-2" r="2.4" fill="#FCA5A5" />
                          <circle cx="0" cy="-29" r="2.2" fill="#EF4444" />
                        </g>
                      )}
                      {isRin && (
                        <g pointerEvents="none">
                          <circle cx="0" cy="0" r="32" fill="url(#rin-water-aura)" />
                          <circle cx="-26" cy="-8" r="2.2" fill="#67E8F9" />
                          <circle cx="26" cy="8" r="2.2" fill="#06B6D4" />
                        </g>
                      )}
                      {isMythicPurple && (
                        <circle
                          cx="0"
                          cy="0"
                          r="30"
                          fill="url(#mythic-purple-aura)"
                          pointerEvents="none"
                        />
                      )}
                      {isActive && (
                        <circle
                          cx="0"
                          cy="0"
                          r="29"
                          fill="none"
                          stroke="#FBBF24"
                          strokeWidth="2.5"
                          strokeDasharray="6 4"
                        />
                      )}
                      {isPassTarget && (
                        <circle
                          cx="0"
                          cy="0"
                          r="29"
                          fill="rgba(59,130,246,0.22)"
                          stroke="#60A5FA"
                          strokeWidth="2.5"
                        />
                      )}
                      {p.shielded && (
                        <circle
                          cx="0"
                          cy="0"
                          r="26"
                          fill="none"
                          stroke={isBarou ? '#EF4444' : '#22D3EE'}
                          strokeWidth="2"
                        />
                      )}
                      {p.stunTurns > 0 && (
                        <circle
                          cx="0"
                          cy="0"
                          r="26"
                          fill="rgba(244,63,94,0.25)"
                          stroke="#FB7185"
                          strokeWidth="2"
                        />
                      )}

                      <circle
                        cx="0"
                        cy="0"
                        r="22"
                        fill="#FFFFFF"
                        stroke={p.team === 'player' ? '#10B981' : '#EF4444'}
                        strokeWidth="2.8"
                      />
                      <image
                        href={plushie.imagePath}
                        x="-20"
                        y="-20"
                        width="40"
                        height="40"
                        clipPath={`url(#turn-clip-${p.plushieId})`}
                        preserveAspectRatio="xMidYMid meet"
                      />
                      <rect
                        x="-31"
                        y="22"
                        width="62"
                        height="13"
                        rx="4"
                        fill="#0B1324"
                        fillOpacity="0.88"
                      />
                      <text
                        x="0"
                        y="31"
                        fill="#F8FAFC"
                        fontSize="8"
                        fontWeight="800"
                        fontFamily="Outfit, sans-serif"
                        textAnchor="middle"
                      >
                        {plushie.name.slice(0, 11)}
                      </text>
                    </g>
                  );
                })}

                {/* Ball Shot / Pass / Zigzag Dribble Path Animation */}
                {ballAnim?.pathD && (
                  <g pointerEvents="none">
                    <path
                      d={ballAnim.pathD}
                      fill="none"
                      stroke={ballAnim.color}
                      strokeWidth={ballAnim.sparks ? '5' : '4'}
                      strokeDasharray={ballAnim.sparks ? undefined : '8 6'}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {ballAnim.sparks?.map((sp, idx) => (
                      <g key={`anim-spark-${idx}`} transform={`translate(${sp.x}, ${sp.y})`}>
                        <circle
                          cx="0"
                          cy="0"
                          r="7.5"
                          fill={ballAnim.water ? '#06B6D4' : '#EF4444'}
                          fillOpacity="0.45"
                        />
                        <path
                          d="M 0 -8 L 2.2 -2.2 L 8 0 L 2.2 2.2 L 0 8 L -2.2 2.2 L -8 0 L -2.2 -2.2 Z"
                          fill={ballAnim.water ? '#A5F3FC' : '#FCA5A5'}
                        />
                      </g>
                    ))}
                  </g>
                )}

                {/* Football */}
                {(() => {
                  const bPt = ballAnim
                    ? { x: ballAnim.x, y: ballAnim.y }
                    : (() => {
                        const c = cellCenter(match.ballCol, match.ballRow);
                        return { x: c.x + 17, y: c.y + 13 };
                      })();
                  return (
                    <g
                      transform={`translate(${bPt.x}, ${bPt.y})`}
                      style={{ transition: 'transform 340ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                      pointerEvents="none"
                    >
                      <circle
                        cx="0"
                        cy="0"
                        r="9.5"
                        fill="#FFFFFF"
                        stroke="#0F172A"
                        strokeWidth="2.4"
                      />
                      <polygon points="0,-4.5 4,-1 2.8,4 -2.8,4 -4,-1" fill="#0F172A" />
                    </g>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Right: Turn Action Controls & Play Log */}
          <aside className="xl:col-span-3 space-y-5">
            <div className="rounded-2xl bg-[#131E36] border border-white/10 p-5 space-y-3.5">
              <h3 className="font-display text-base font-bold text-white">
                Acciones del Turno
              </h3>

              {match.turnOwner !== 'PLAYER' ? (
                <p className="text-xs text-slate-300 py-4">
                  Esperando la jugada del equipo rival...
                </p>
              ) : (
                <div className="space-y-2">
                  {match.subStep === 'SELECT_MOVE' && (
                    <button
                      type="button"
                      onClick={handleStayAndAct}
                      className="w-full py-2.5 px-3.5 rounded-xl bg-[#0F182C] hover:bg-[#172440] text-slate-200 border border-white/15 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Footprints className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      <span>Quedarse aquí y actuar</span>
                    </button>
                  )}

                  {playerHasBall ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setMatch({
                            ...match,
                            subStep:
                              match.subStep === 'SELECT_PASS_TARGET'
                                ? match.hasMovedThisTurn
                                  ? 'SELECT_ACTION'
                                  : 'SELECT_MOVE'
                                : 'SELECT_PASS_TARGET',
                            bannerText:
                              'Haz clic en un compañero del campo o elige debajo para pasar.',
                          })
                        }
                        className={`w-full py-2.5 px-3.5 rounded-xl font-display text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          match.subStep === 'SELECT_PASS_TARGET'
                            ? 'bg-blue-500 text-white ring-2 ring-blue-300'
                            : 'bg-blue-600 hover:bg-blue-500 text-white'
                        }`}
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>Pasar balón a compañero</span>
                      </button>

                      {match.subStep === 'SELECT_PASS_TARGET' && (
                        <div className="grid grid-cols-1 gap-1.5 pl-1">
                          {match.players
                            .filter((p) => p.team === 'player' && p.uid !== activeActor.uid)
                            .map((tm) => (
                              <button
                                key={tm.uid}
                                type="button"
                                onClick={() => handleExecutePass(tm.uid)}
                                className="py-1.5 px-3 rounded-lg bg-[#0F182C] hover:bg-blue-600/25 border border-blue-400/30 text-xs font-semibold text-blue-200 text-left cursor-pointer"
                              >
                                Pasar a {PLUSHIES[tm.plushieId].name} (Col {tm.col + 1})
                              </button>
                            ))}
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={dribbleCd > 0}
                        onClick={() =>
                          setMatch({
                            ...match,
                            subStep:
                              match.subStep === 'SELECT_DRIBBLE_TILE'
                                ? match.hasMovedThisTurn
                                  ? 'SELECT_ACTION'
                                  : 'SELECT_MOVE'
                                : 'SELECT_DRIBBLE_TILE',
                            bannerText: activeIsBarou
                              ? 'Elige una casilla roja (hasta 3 pasos) para el drible en zigzag con chispas rojas.'
                              : 'Haz clic en una casilla cian del campo para driblear.',
                          })
                        }
                        className={`w-full py-2.5 px-3.5 rounded-xl font-display text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed ${
                          activeIsBarou
                            ? match.subStep === 'SELECT_DRIBBLE_TILE'
                              ? 'bg-rose-500 text-white ring-2 ring-rose-200'
                              : 'bg-rose-600 hover:bg-rose-500 text-white'
                            : match.subStep === 'SELECT_DRIBBLE_TILE'
                              ? 'bg-cyan-300 text-slate-950 ring-2 ring-white'
                              : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                        }`}
                      >
                        {activeIsBarou ? (
                          <Zap className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Shield className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {dribbleCd > 0
                            ? `${activeIsBarou ? 'Drible en Zigzag' : 'Driblear'} (${dribbleCd}t)`
                            : activeIsBarou
                              ? 'Drible en Zigzag (chispas rojas)'
                              : 'Driblear (protege balón)'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setMatch({
                            ...match,
                            subStep:
                              match.subStep === 'SELECT_SHOOT_ZONE'
                                ? match.hasMovedThisTurn
                                  ? 'SELECT_ACTION'
                                  : 'SELECT_MOVE'
                                : 'SELECT_SHOOT_ZONE',
                            bannerText:
                              'Elige Arriba, Centro o Abajo en la portería para disparar.',
                          })
                        }
                        className={`w-full py-2.5 px-3.5 rounded-xl font-display text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          match.subStep === 'SELECT_SHOOT_ZONE'
                            ? 'bg-emerald-400 text-slate-950 ring-2 ring-white'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        }`}
                      >
                        <Target className="w-4 h-4" aria-hidden="true" />
                        <span>Disparar a portería</span>
                      </button>

                      {(match.subStep === 'SELECT_SHOOT_ZONE' ||
                        match.subStep === 'SELECT_GYRO_ZONE') && (
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['TOP', 'MID', 'BOT'] as GoalZone[]).map((z) => (
                            <button
                              key={z}
                              type="button"
                              onClick={() => handleExecuteShoot(z)}
                              className={`py-2 px-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                match.subStep === 'SELECT_GYRO_ZONE'
                                  ? 'bg-purple-500/25 hover:bg-purple-500/40 border-purple-400/50 text-fuchsia-200'
                                  : 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/40 text-emerald-200'
                              }`}
                            >
                              {z === 'TOP' ? 'Arriba' : z === 'MID' ? 'Centro' : 'Abajo'}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!canAdjacentTackle}
                        onClick={() => handleTackleOrPress('TACKLE')}
                        className="w-full py-2.5 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-display text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Swords className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {canAdjacentTackle
                            ? 'Entrada / Robar balón'
                            : 'Acércate al rival para robar'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTackleOrPress('MARK')}
                        className="w-full py-2.5 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Shield className="w-4 h-4" aria-hidden="true" />
                        <span>Marcar / Cerrar espacios</span>
                      </button>
                    </>
                  )}

                  {/* Complete Free Kick Abilities with Individual Cooldowns */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <p className="text-[11px] font-semibold text-slate-400">
                      Habilidades de {activePlushie.name}:
                    </p>
                    {activeAbilityList.map((ab) => {
                      const cd = activeActor.skillCooldowns[ab.key] ?? 0;
                      const missingBall = ab.requiresBall && !playerHasBall;
                      const isDisabled = cd > 0 || missingBall;
                      const IconComp =
                        ab.key === 'hunterEye'
                          ? Eye
                          : ab.key === 'destroyerEye'
                            ? Droplets
                            : ab.key === 'reoCopy'
                              ? Shuffle
                              : ab.key === 'luck'
                                ? Puzzle
                                : ab.key === 'kingFeint' || ab.key === 'modoDestroyer'
                                  ? Flame
                                  : Zap;

                      return (
                        <button
                          key={ab.key}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handleExecuteAbility(ab.key)}
                          className={`w-full py-2.5 px-3.5 rounded-xl font-display text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed ${getToneButtonClasses(
                            ab.tone
                          )}`}
                        >
                          <IconComp className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {cd > 0
                              ? `${ab.label} · Recarga (${cd}t)`
                              : missingBall
                                ? `${ab.label} (requiere balón)`
                                : ab.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!match.hasMovedThisTurn && match.turnOwner === 'PLAYER' && (
                <div className="pt-2 border-t border-white/10">
                  <p className="text-[11px] text-slate-400 mb-2">
                    Cambiar titular antes de mover:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.players
                      .filter((p) => p.team === 'player')
                      .map((p) => (
                        <button
                          key={p.uid}
                          type="button"
                          onClick={() => handleSelectActivePlayer(p.uid)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                            p.uid === activeActor.uid
                              ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                              : 'bg-[#0F182C] border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {PLUSHIES[p.plushieId].name}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Play-by-Play Turn Log */}
            <div className="rounded-2xl bg-[#131E36] border border-white/10 p-5">
              <h3 className="font-display text-sm font-bold text-white mb-3">
                Registro de Turnos
              </h3>
              <ul className="space-y-2 text-xs text-slate-300 max-h-52 overflow-y-auto">
                {match.turnLog.map((entry, idx) => (
                  <li
                    key={idx}
                    className={`pb-2 border-b border-white/5 last:border-none last:pb-0 ${
                      idx === 0 ? 'text-white font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {entry}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {/* FINISHED MATCH RESULT */}
      {phase === 'FINISHED' && lastReward && (
        <div className="rounded-2xl bg-[#131E36] border border-white/15 p-6 sm:p-8 space-y-5 animate-modal-pop max-w-2xl mx-auto">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p
                className={`font-display text-2xl sm:text-3xl font-extrabold ${
                  lastReward.playerScore > lastReward.rivalScore
                    ? 'text-emerald-400'
                    : lastReward.playerScore === lastReward.rivalScore
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }`}
              >
                {lastReward.playerScore > lastReward.rivalScore
                  ? '¡VICTORIA TÁCTICA 5V5!'
                  : lastReward.playerScore === lastReward.rivalScore
                    ? 'EMPATE REÑIDO'
                    : 'DERROTA AJUSTADA'}
              </p>
              <p className="text-sm text-slate-300 mt-1">
                Marcador final: <strong className="text-white">{lastReward.playerScore}</strong> -{' '}
                <strong className="text-white">{lastReward.rivalScore}</strong> frente a{' '}
                {rival.teamName}.
              </p>
            </div>

            <Trophy
              className={`w-11 h-11 shrink-0 ${
                lastReward.playerScore > lastReward.rivalScore
                  ? 'text-amber-400'
                  : lastReward.playerScore === lastReward.rivalScore
                    ? 'text-slate-300'
                    : 'text-slate-600'
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="rounded-xl bg-[#0F182C] border border-white/10 p-4 flex flex-wrap items-center gap-6 text-sm">
            <div className="flex items-center gap-2 font-mono font-bold tabular-nums text-amber-300">
              <Coins className="w-4 h-4" aria-hidden="true" />
              <span>+{lastReward.coins} Fichas</span>
            </div>
            {lastReward.supreme > 0 && (
              <div className="flex items-center gap-2 font-mono font-bold tabular-nums text-fuchsia-300">
                <Gem className="w-4 h-4" aria-hidden="true" />
                <span>+{lastReward.supreme} Fichajes Supremos</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleStartMatch}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-sm font-extrabold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Revancha inmediata</span>
            </button>
            <button
              type="button"
              onClick={handleRerollRival}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F182C] hover:bg-[#172440] text-white border border-white/10 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-fuchsia-300" aria-hidden="true" />
              <span>Elegir equipo y rival nuevo</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
