export enum Rarity {
  BASICO = 'BASICO',
  COMUN = 'COMUN',
  EPICO = 'EPICO',
  LEGENDARIO = 'LEGENDARIO',
  MITICO = 'MITICO',
}

export enum GameState {
  TITLE_MENU = 'TITLE_MENU',
  PLAYING = 'PLAYING',
}

export type PlushieId =
  | 'isagi_team_z'
  | 'kunigami_team_z'
  | 'bachira_team_z'
  | 'isagi'
  | 'nagi'
  | 'reo_team_v'
  | 'barou_team_x'
  | 'itoshi_rin'
  | 'yukimiya_sub20'
  | 'reo_sub20'
  | 'rin_sub20'
  | 'barou_sanrio';

export type TeamGroup = 'TEAM_Z' | 'TEAM_WHITE' | 'TEAM_V' | 'TEAM_X' | 'THIRD_SELECTION' | 'U20';

export type KickStyle =
  | 'STRAIGHT'
  | 'POWER_SHOT'
  | 'FEINT'
  | 'IMPERFECT_COPYCAT'
  | 'KING_SHOT'
  | 'SANRIO_KING_SHOT'
  | 'CURVE'
  | 'AGILE'
  | 'INVERTED_CURVE'
  | 'COPYCAT'
  | 'DESTROYER_CURVE';

export type ActiveSection =
  | 'ruleta'
  | 'tienda_evento'
  | 'tiro_libre'
  | 'partidos'
  | 'entrenar'
  | 'egodex'
  | 'reglas';

export type WheelType = 'clasica' | 'supremos';

export interface PlushieDef {
  id: PlushieId;
  dexNumber: string;
  name: string;
  fullName: string;
  rarity: Rarity;
  rarityLabel: string;
  probability: number; // Base percentage (sum = 100)
  boostedProbability: number; // Percentage during Chemical Reaction luck boost (sum = 100)
  supremeProbability?: number; // Base percentage in Fichajes Supremos wheel
  supremeBoostedProbability?: number; // Boosted percentage in Fichajes Supremos wheel
  eventShopCost?: number; // Cost in Fichajes Supremos for Event Shop exclusives
  clickReward: number; // Fichas earned per click (5, 10, 20, 25, 35)
  supremeClickReward: number; // Fichajes Supremos earned per click (0 for Basico/Comun, 4 for Epico+)
  kickStyle: KickStyle;
  kickStyleLabel: string;
  imagePath: string;
  jerseyNumber: string;
  teamLabel: string;
  teamGroup: TeamGroup;
  description: string;
  sellValue: number;
  accentHex: string;
}

export interface WheelSector {
  index: number;
  plushieId: PlushieId;
}

export interface CollectionEntry {
  plushieId: PlushieId;
  count: number;
  totalObtained: number;
  firstObtainedAt: number;
}

export interface SpinHistoryItem {
  id: string;
  plushieId: PlushieId;
  rarity: Rarity;
  timestamp: number;
  wasNew: boolean;
  reactionTriggered?: string;
  wheelType?: WheelType;
}

export interface SavedProgress {
  coins: number;
  supremeFichajes: number;
  totalSpins: number;
  freeKickGoals: number;
  freeKickAttempts: number;
  matchWins: number;
  matchPlayed: number;
  featuredPlushieId: PlushieId | null;
  collection: Record<PlushieId, CollectionEntry | null>;
  history: SpinHistoryItem[];
  soundEnabled: boolean;
  luckBoostExpiresAt: number | null;
  activeReactionName: string | null;
}
