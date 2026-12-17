import {
  PlushieDef,
  PlushieId,
  Rarity,
  SavedProgress,
  TeamGroup,
  WheelSector,
} from '../types/game';

export const SPIN_COST = 50;
export const SUPREME_SPIN_COST = 40;
export const BAROU_SANRIO_EVENT_COST = 1000;
export const STARTING_COINS = 300;
export const LUCK_BOOST_DURATION_MS = 60_000; // 1 minuto
export const FREE_KICK_GOAL_REWARD = 25;
export const FREE_KICK_CORNER_BONUS = 15;

export const GAGAMARU_GOALKEEPER = {
  name: 'Gagamaru Peluche',
  jerseyNumber: '#6',
  teamLabel: 'Portero · Team Z',
  imagePath: '/assets/aistudio/51sRivwo55L._AC_UF894_1000_QL80__63627942.jpg',
};

export const AIKU_DEFENDER = {
  name: 'Oliver Aiku',
  jerseyNumber: '#2',
  teamLabel: 'Defensa · Japón U-20',
  imagePath: '/assets/aistudio/images__1__4ec69611.jpeg',
};

export const PLUSHIES: Record<PlushieId, PlushieDef> = {
  isagi_team_z: {
    id: 'isagi_team_z',
    dexNumber: '001',
    name: 'Isagi Team Z',
    fullName: 'Isagi Team Z',
    rarity: Rarity.BASICO,
    rarityLabel: 'Básico',
    probability: 12,
    boostedProbability: 8,
    clickReward: 5,
    supremeClickReward: 0,
    kickStyle: 'STRAIGHT',
    kickStyleLabel: 'Tiro recto · Pieza Luck',
    imagePath:
      '/assets/aistudio/6a672404ced6864b830a7aa8-2pcs-anime-pillow-bachira-isagi-yoichi_73f2918c.jpg',
    jerseyNumber: '#11',
    teamLabel: 'Team Z',
    teamGroup: 'TEAM_Z',
    description:
      'Versión inicial de Yoichi Isagi con la equipación azul del Team Z y dorsal 11. En tiro libre patea recto y aparece la pieza Luck en un ángulo al azar.',
    sellValue: 20,
    accentHex: '#94A3B8',
  },
  kunigami_team_z: {
    id: 'kunigami_team_z',
    dexNumber: '002',
    name: 'Kunigami Team Z',
    fullName: 'Kunigami Team Z',
    rarity: Rarity.BASICO,
    rarityLabel: 'Básico',
    probability: 12,
    boostedProbability: 8,
    clickReward: 5,
    supremeClickReward: 0,
    kickStyle: 'POWER_SHOT',
    kickStyleLabel: 'Potente y rápido · Power Shot',
    imagePath: '/assets/aistudio/D_NQ_NP_689854-MLM104511238836_012026-O_40c1140e.webp',
    jerseyNumber: '#9',
    teamLabel: 'Team Z',
    teamGroup: 'TEAM_Z',
    description:
      'Rensuke Kunigami con cabello naranja y uniforme azul dorsal 9 del Team Z. Disparo potente y rápido capaz de sobrepasar al arquero, más la habilidad Power Shot.',
    sellValue: 20,
    accentHex: '#FB923C',
  },
  bachira_team_z: {
    id: 'bachira_team_z',
    dexNumber: '003',
    name: 'Bachira Team Z',
    fullName: 'Bachira Team Z',
    rarity: Rarity.BASICO,
    rarityLabel: 'Básico',
    probability: 12,
    boostedProbability: 8,
    clickReward: 5,
    supremeClickReward: 0,
    kickStyle: 'AGILE',
    kickStyleLabel: 'Tiro ágil · Monster Trance',
    imagePath: '/assets/aistudio/511JXCaXJoL_900ef7c3.jpg',
    jerseyNumber: '#8',
    teamLabel: 'Team Z',
    teamGroup: 'TEAM_Z',
    description:
      'Meguru Bachira con uniforme azul dorsal 8 del Team Z. En tiro libre activa Monster Trance para hacer salir al arquero, driblarlo y definir a placer.',
    sellValue: 20,
    accentHex: '#FACC15',
  },
  isagi: {
    id: 'isagi',
    dexNumber: '004',
    name: 'Isagi Team White',
    fullName: 'Isagi Team White',
    rarity: Rarity.COMUN,
    rarityLabel: 'Común',
    probability: 12,
    boostedProbability: 8,
    clickReward: 10,
    supremeClickReward: 0,
    kickStyle: 'STRAIGHT',
    kickStyleLabel: 'Tiro recto · Pieza Luck',
    imagePath: '/assets/aistudio/s-l400_fb68757b.jpg',
    jerseyNumber: '#15',
    teamLabel: 'Team White',
    teamGroup: 'TEAM_WHITE',
    description:
      'Versión Team White de Yoichi Isagi con guiño confiado y uniforme blanco dorsal 15. En tiro libre patea recto y aparece la pieza Luck en un ángulo al azar.',
    sellValue: 35,
    accentHex: '#3B82F6',
  },
  nagi: {
    id: 'nagi',
    dexNumber: '005',
    name: 'Nagi',
    fullName: 'Nagi Team V',
    rarity: Rarity.EPICO,
    rarityLabel: 'Épico',
    probability: 12,
    boostedProbability: 12,
    supremeProbability: 20,
    supremeBoostedProbability: 15,
    clickReward: 20,
    supremeClickReward: 4,
    kickStyle: 'FEINT',
    kickStyleLabel: 'Amague · Five Stage Volley · Mi Tesoro',
    imagePath: '/assets/aistudio/s-l1200__1__defcf5e3.jpg',
    jerseyNumber: '#11',
    teamLabel: 'Team V Negro',
    teamGroup: 'TEAM_V',
    description:
      'Genio del control con uniforme negro dorsal 11 del Team V. En tiro libre ejecuta Five Stage Volley y junto a Reo Team V desbloquea «Mi Tesoro» en Partidos.',
    sellValue: 110,
    accentHex: '#F59E0B',
  },
  reo_team_v: {
    id: 'reo_team_v',
    dexNumber: '011',
    name: 'Reo Team V',
    fullName: 'Reo Team V',
    rarity: Rarity.EPICO,
    rarityLabel: 'Épico',
    probability: 12,
    boostedProbability: 12,
    supremeProbability: 15,
    supremeBoostedProbability: 15,
    clickReward: 20,
    supremeClickReward: 4,
    kickStyle: 'IMPERFECT_COPYCAT',
    kickStyleLabel: 'Copia imperfecta (Básico–Épico) · Mi Tesoro',
    imagePath: '/assets/aistudio/s-l400__1__74b23f96.jpg',
    jerseyNumber: '#9',
    teamLabel: 'Team V Negro',
    teamGroup: 'TEAM_V',
    description:
      'Reo Mikage con uniforme negro dorsal 9 del Team V. Solo puede copiar técnicas de Básico a Épico (copia imperfecta ~85%), pero junto a Nagi Team V activa «Mi Tesoro».',
    sellValue: 110,
    accentHex: '#A855F7',
  },
  barou_team_x: {
    id: 'barou_team_x',
    dexNumber: '006',
    name: 'Barou Team X',
    fullName: 'Barou Team X',
    rarity: Rarity.EPICO,
    rarityLabel: 'Épico',
    probability: 8,
    boostedProbability: 8,
    supremeProbability: 15,
    supremeBoostedProbability: 10,
    clickReward: 20,
    supremeClickReward: 4,
    kickStyle: 'KING_SHOT',
    kickStyleLabel: 'Chispas rojas · Finta del Rey · Ojo de Cazador',
    imagePath: '/assets/aistudio/51rwkuVxzNL_24440d1d.jpg',
    jerseyNumber: '#10',
    teamLabel: 'Team X',
    teamGroup: 'TEAM_X',
    description:
      'El Rey Shoei Barou con su uniforme blanco dorsal 10 del Team X. Dispara con chispas rojas y domina la Finta del Rey y el Ojo de Cazador junto a Aiku.',
    sellValue: 115,
    accentHex: '#EF4444',
  },
  itoshi_rin: {
    id: 'itoshi_rin',
    dexNumber: '007',
    name: 'Itoshi Rin 3ra Selección',
    fullName: 'Itoshi Rin 3ra Selección',
    rarity: Rarity.LEGENDARIO,
    rarityLabel: 'Legendario',
    probability: 8,
    boostedProbability: 12,
    supremeProbability: 20,
    supremeBoostedProbability: 25,
    clickReward: 25,
    supremeClickReward: 4,
    kickStyle: 'CURVE',
    kickStyleLabel: 'Aura de agua · Ojo Destroyer',
    imagePath: '/assets/aistudio/s-l1600_fdb4eeab.jpg',
    jerseyNumber: '#1',
    teamLabel: '3ra Selección Rojo',
    teamGroup: 'THIRD_SELECTION',
    description:
      'Prodigio número 1 de la Tercera Selección con uniforme rojo dorsal 1. Disparo con aura de agua y efecto curvo; con Ojo Destroyer su curva se vuelve más cerrada y agresiva.',
    sellValue: 250,
    accentHex: '#06B6D4',
  },
  yukimiya_sub20: {
    id: 'yukimiya_sub20',
    dexNumber: '008',
    name: 'Yukimiya Sub20',
    fullName: 'Yukimiya Sub20',
    rarity: Rarity.MITICO,
    rarityLabel: 'Mítico',
    probability: 4,
    boostedProbability: 8,
    supremeProbability: 10,
    supremeBoostedProbability: 10,
    clickReward: 35,
    supremeClickReward: 4,
    kickStyle: 'INVERTED_CURVE',
    kickStyleLabel: 'Gyro Shot · Curva invertida doble',
    imagePath: '/assets/aistudio/s-l1200__2__8fddfc9b.jpg',
    jerseyNumber: '#5',
    teamLabel: 'Blue Lock Eleven Sub-20',
    teamGroup: 'U20',
    description:
      'Kenyu Yukimiya del equipo Sub-20 con gafas deportivas y dorsal 5. Su tiro curvo invierte la trayectoria en ambos lados: si apuntas a la izquierda va a la derecha, y si apuntas a la derecha va a la izquierda.',
    sellValue: 350,
    accentHex: '#A855F7',
  },
  reo_sub20: {
    id: 'reo_sub20',
    dexNumber: '009',
    name: 'Reo Sub20',
    fullName: 'Reo Sub20',
    rarity: Rarity.MITICO,
    rarityLabel: 'Mítico',
    probability: 4,
    boostedProbability: 8,
    supremeProbability: 10,
    supremeBoostedProbability: 10,
    clickReward: 35,
    supremeClickReward: 4,
    kickStyle: 'COPYCAT',
    kickStyleLabel: 'Copiar · Habilidad al azar',
    imagePath: '/assets/aistudio/images__2__fc6a23d0.jpeg',
    jerseyNumber: '#14',
    teamLabel: 'Blue Lock Eleven Sub-20',
    teamGroup: 'U20',
    description:
      'Reo Mikage del equipo Sub-20 con dorsal 14 y cabello violeta. Su estilo Camaleón «Copiar» replica al azar cualquier habilidad de tiro libre existente en cada jugada.',
    sellValue: 360,
    accentHex: '#9333EA',
  },
  rin_sub20: {
    id: 'rin_sub20',
    dexNumber: '010',
    name: 'Rin Sub20',
    fullName: 'Rin Sub20',
    rarity: Rarity.MITICO,
    rarityLabel: 'Mítico',
    probability: 4,
    boostedProbability: 8,
    supremeProbability: 10,
    supremeBoostedProbability: 15,
    clickReward: 35,
    supremeClickReward: 4,
    kickStyle: 'DESTROYER_CURVE',
    kickStyleLabel: 'Curva abierta agresiva · Ojo y Modo Destroyer',
    imagePath: '/assets/aistudio/fe5f9bb78fa4ccb0f3d93063b4e58e15ab8c5bee_original_a4ce4d09.jpeg',
    jerseyNumber: '#10',
    teamLabel: 'Blue Lock Eleven Sub-20',
    teamGroup: 'U20',
    description:
      'Itoshi Rin capitán Sub-20 con dorsal 10. Posee las habilidades de Rin 3ra Selección con un tiro curvo más abierto y agresivo, además del «Modo Destroyer» para una curva aún más extensa y letal.',
    sellValue: 375,
    accentHex: '#06B6D4',
  },
  barou_sanrio: {
    id: 'barou_sanrio',
    dexNumber: '012',
    name: 'Barou Sanrio',
    fullName: 'Barou Sanrio',
    rarity: Rarity.MITICO,
    rarityLabel: 'Mítico',
    probability: 0,
    boostedProbability: 0,
    eventShopCost: BAROU_SANRIO_EVENT_COST,
    clickReward: 35,
    supremeClickReward: 4,
    kickStyle: 'SANRIO_KING_SHOT',
    kickStyleLabel: 'Chispas Sanrio · Finta del Rey · Ojo de Cazador',
    imagePath: '/assets/aistudio/10076427.jpg_c21661e3.webp',
    jerseyNumber: 'XO',
    teamLabel: 'Evento Sanrio × Badtz-Maru',
    teamGroup: 'TEAM_X',
    description:
      'Edición Mítica de Shoei Barou junto a Badtz-Maru de Sanrio, exclusiva de la Tienda de Personajes de Evento por 1000 Fichajes Supremos. Combina chispas rojas míticas, Finta del Rey y Ojo de Cazador junto a Aiku.',
    sellValue: 400,
    accentHex: '#E11D48',
  },
};

export const PLUSHIE_LIST: PlushieDef[] = [
  PLUSHIES.isagi_team_z,
  PLUSHIES.kunigami_team_z,
  PLUSHIES.bachira_team_z,
  PLUSHIES.isagi,
  PLUSHIES.nagi,
  PLUSHIES.reo_team_v,
  PLUSHIES.barou_team_x,
  PLUSHIES.itoshi_rin,
  PLUSHIES.yukimiya_sub20,
  PLUSHIES.reo_sub20,
  PLUSHIES.rin_sub20,
  PLUSHIES.barou_sanrio,
];

export const EVENT_SHOP_PLUSHIES: PlushieDef[] = [PLUSHIES.barou_sanrio];

export interface ChemicalReactionDef {
  teamGroup: TeamGroup;
  name: string;
  teamDisplayName: string;
  members: PlushieId[];
  minRequired: number;
  description: string;
}

export const CHEMICAL_REACTIONS: ChemicalReactionDef[] = [
  {
    teamGroup: 'TEAM_Z',
    name: 'Reacción Química: Team Z',
    teamDisplayName: 'Team Z',
    members: ['isagi_team_z', 'kunigami_team_z', 'bachira_team_z'],
    minRequired: 2,
    description:
      'Al conseguir 2 o más personajes distintos del Team Z (Isagi, Kunigami o Bachira), aumenta tu suerte durante 1 minuto (Épico 32%, Legendario 12% y Mítico 24%).',
  },
  {
    teamGroup: 'TEAM_V',
    name: 'Reacción Química: Mi Tesoro (Team V)',
    teamDisplayName: 'Team V',
    members: ['nagi', 'reo_team_v'],
    minRequired: 2,
    description:
      'Al reunir a Nagi Team V y Reo Team V, activa suerte durante 1 minuto y desbloquea la habilidad combinada «Mi Tesoro» al ponerlos juntos en Partidos 5v5.',
  },
];

// 25-sector normal distribution (4% each):
// 3 Isagi Z (12%), 3 Kunigami Z (12%), 3 Bachira Z (12%), 3 Isagi White (12%), 3 Nagi (12%), 3 Reo V (12%), 2 Barou X (8%), 2 Rin 3ra (8%), 1 Yukimiya (4%), 1 Reo Sub20 (4%), 1 Rin Sub20 (4%)
const NORMAL_SECTOR_PATTERN: PlushieId[] = [
  'isagi_team_z',
  'isagi',
  'kunigami_team_z',
  'nagi',
  'bachira_team_z',
  'reo_team_v',
  'barou_team_x',
  'isagi_team_z',
  'itoshi_rin',
  'reo_sub20',
  'kunigami_team_z',
  'nagi',
  'yukimiya_sub20',
  'bachira_team_z',
  'isagi',
  'reo_team_v',
  'barou_team_x',
  'isagi_team_z',
  'rin_sub20',
  'itoshi_rin',
  'kunigami_team_z',
  'nagi',
  'bachira_team_z',
  'reo_team_v',
  'isagi',
];

// 25-sector luck-boosted distribution (4% each):
// 2 Isagi Z (8%), 2 Kunigami Z (8%), 2 Bachira Z (8%), 2 Isagi White (8%), 3 Nagi (12%), 3 Reo V (12%), 2 Barou X (8%), 3 Rin 3ra (12%), 2 Yukimiya (8%), 2 Reo Sub20 (8%), 2 Rin Sub20 (8%)
const BOOSTED_SECTOR_PATTERN: PlushieId[] = [
  'isagi_team_z',
  'nagi',
  'isagi',
  'itoshi_rin',
  'reo_team_v',
  'kunigami_team_z',
  'yukimiya_sub20',
  'barou_team_x',
  'nagi',
  'rin_sub20',
  'bachira_team_z',
  'reo_sub20',
  'itoshi_rin',
  'reo_team_v',
  'isagi_team_z',
  'barou_team_x',
  'yukimiya_sub20',
  'reo_sub20',
  'kunigami_team_z',
  'rin_sub20',
  'nagi',
  'itoshi_rin',
  'reo_team_v',
  'bachira_team_z',
  'isagi',
];

export const NORMAL_WHEEL_SECTORS: WheelSector[] = NORMAL_SECTOR_PATTERN.map(
  (plushieId, index) => ({ index, plushieId })
);

export const BOOSTED_WHEEL_SECTORS: WheelSector[] = BOOSTED_SECTOR_PATTERN.map(
  (plushieId, index) => ({ index, plushieId })
);

// 20-sector "Fichajes Supremos" normal distribution (5% each) — Epic to Mythic ONLY:
// 4 Nagi (20%), 3 Reo V (15%), 3 Barou X (15%), 4 Rin 3ra (20%), 2 Yukimiya (10%), 2 Reo Sub20 (10%), 2 Rin Sub20 (10%)
const SUPREME_SECTOR_PATTERN: PlushieId[] = [
  'nagi',
  'reo_team_v',
  'itoshi_rin',
  'barou_team_x',
  'yukimiya_sub20',
  'nagi',
  'itoshi_rin',
  'reo_team_v',
  'reo_sub20',
  'barou_team_x',
  'rin_sub20',
  'itoshi_rin',
  'nagi',
  'reo_team_v',
  'yukimiya_sub20',
  'barou_team_x',
  'itoshi_rin',
  'nagi',
  'reo_sub20',
  'rin_sub20',
];

// 20-sector "Fichajes Supremos" boosted distribution (5% each) — Epic to Mythic ONLY:
// 3 Nagi (15%), 3 Reo V (15%), 2 Barou X (10%), 5 Rin 3ra (25%), 2 Yukimiya (10%), 2 Reo Sub20 (10%), 3 Rin Sub20 (15%)
const SUPREME_BOOSTED_SECTOR_PATTERN: PlushieId[] = [
  'nagi',
  'itoshi_rin',
  'reo_team_v',
  'yukimiya_sub20',
  'itoshi_rin',
  'rin_sub20',
  'barou_team_x',
  'reo_sub20',
  'reo_team_v',
  'itoshi_rin',
  'yukimiya_sub20',
  'rin_sub20',
  'nagi',
  'barou_team_x',
  'itoshi_rin',
  'reo_sub20',
  'reo_team_v',
  'itoshi_rin',
  'rin_sub20',
  'nagi',
];

export const SUPREME_WHEEL_SECTORS: WheelSector[] = SUPREME_SECTOR_PATTERN.map(
  (plushieId, index) => ({ index, plushieId })
);

export const SUPREME_BOOSTED_WHEEL_SECTORS: WheelSector[] = SUPREME_BOOSTED_SECTOR_PATTERN.map(
  (plushieId, index) => ({ index, plushieId })
);

export const INITIAL_SAVED_PROGRESS: SavedProgress = {
  coins: STARTING_COINS,
  supremeFichajes: 0,
  totalSpins: 0,
  freeKickGoals: 0,
  freeKickAttempts: 0,
  matchWins: 0,
  matchPlayed: 0,
  featuredPlushieId: null,
  collection: {
    isagi_team_z: null,
    kunigami_team_z: null,
    bachira_team_z: null,
    isagi: null,
    nagi: null,
    reo_team_v: null,
    barou_team_x: null,
    itoshi_rin: null,
    yukimiya_sub20: null,
    reo_sub20: null,
    rin_sub20: null,
    barou_sanrio: null,
  },
  history: [],
  soundEnabled: true,
  luckBoostExpiresAt: null,
  activeReactionName: null,
};
