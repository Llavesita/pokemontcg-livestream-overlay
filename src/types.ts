export type EnergyType = 'Colorless' | 'Grass' | 'Fire' | 'Water' | 'Lightning' | 'Psychic' | 'Fighting' | 'Darkness' | 'Metal' | 'Dragon' | 'Fairy';

export interface Attack {
  name: string;
  cost: EnergyType[];
  damage: string;
}

export interface Ability {
  name: string;
  type: 'Ability' | 'VSTAR Power' | 'ex' | 'Ancient' | 'Future';
  description?: string;
}

export interface PokemonCard {
  id: string; // Internal id for tracking
  name: string;
  hp: number;
  imageUrl: string; // URL or blank for placeholder
  fallbackImageUrl?: string;
  supertype?: string;
  subtypes?: string[];
  setCode?: string; // e.g. "SCR", "PRE"
  attacks: Attack[];
  ability?: Ability;
}

export interface PlayerState {
  name: string;
  countryCode: string;
  record: string; // e.g. "14/2/1"
  score: number; // 0, 1, 2
  prizes: number; // 0 to 6
  deck: PokemonCard[]; // Pool of available cards
  activePokemonId: string | null;
  activeDamage: number;
  activeBonusHp?: number;
  activeEnergies?: string[];
  activeConditions?: {
    poisoned?: boolean;
    burned?: boolean;
    asleep?: boolean;
    paralyzed?: boolean;
    confused?: boolean;
  };
  showExtraBench?: boolean;
  showcaseExtraBench?: boolean;
  showcaseCardId?: string | null;
  bench: { id: string | null, damage: number, bonusHp?: number, energies?: string[] }[]; // Array of 8 slots to handle "banca extra" max
  statuses: {
    energy: boolean;
    supporter: boolean;
    retreat: boolean;
  };
}

export interface LayoutConfig {
  activeExZoom: number;
  activeExY: number;
  activeNonExZoom: number;
  activeNonExY: number;
  benchExZoom: number;
  benchExY: number;
  benchNonExZoom: number;
  benchNonExY: number;
  antialias?: boolean;
}

export interface GameState {
  player1: PlayerState;
  player2: PlayerState;
  matchInfo: {
    title: string;
    timer: string; // Used as fallback or starting value if not running
    timerSeconds?: number;
    timerRunning?: boolean;
    timerUpdatedAt?: number;
  };
  layoutConfig?: LayoutConfig;
  theme?: "default" | "retro-neon" | "team-rocket";
  topDeckTrigger?: number;
  stadium?: {
    name: string;
    imageUrl: string;
  };
  lastUpdated?: number;
}
