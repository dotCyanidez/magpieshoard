export type AbilityKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export const ABILITY_KEYS: readonly AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

export type RuleSource = 'srd-2024' | 'homebrew';

export type HomebrewType = 'species' | 'class' | 'subclass' | 'background' | 'item' | 'feat';

export type CreatureRole = 'wildshape' | 'familiar' | 'companion';

export type RechargeType = 'short_rest' | 'long_rest' | 'passive';

export interface AbilityScoreInput {
  ability: AbilityKey;
  baseScore: number; // 8..15 (Point Buy)
  bonus: number; // 0..2 (2024 Background)
  otherModifier: number; // -10..10
  overrideScore: number | null; // 1..30
}

export interface CharacterBioInput {
  useAlignment: boolean; // defaults to false (V8 Toggle/UseAlignment)
  alignmentIndex: string | null;
  hair: string | null;
  skin: string | null;
  eyes: string | null;
  height: string | null;
  age: string | null;
  gender: string | null;
  backstory: string | null;
}

export interface CharacterLiveState {
  currentHp: number;
  tempHp: number;
  expendedHitDice: number;
  deathSaveSuccesses: number; // 0..3
  deathSaveFailures: number; // 0..3
  gp: number;
  sp: number;
  cp: number;
}

export interface HealthResponse {
  status: 'ok';
  service: string;
  timestamp: string;
}

export interface UserDto {
  id: string;
  email: string;
  displayName: string | null;
  linkedProviders: string[];
  createdAt: string;
}

export interface AuthResponse {
  user: UserDto;
  token: string;
}

export interface RulesFeatureDto {
  id: string;
  name: string;
  summary: string;
  description: string;
  levelRequired?: number;
  recharge?: 'short_rest' | 'long_rest' | null;
  maxUses?: number | null;
}

export interface RulesChoiceOptionDto {
  id: string;
  label: string;
  tooltip: string;
}

export interface RulesChoiceGroupDto {
  id: string;
  label: string;
  count: number;
  options: RulesChoiceOptionDto[];
}

export interface SpeciesDto {
  id: string;
  name: string;
  source: RuleSource;
  speedFt: number;
  size: string;
  lore: string;
  artworkKey: string | null;
  features: RulesFeatureDto[];
  choices: RulesChoiceGroupDto[];
}

export interface SubclassDto {
  id: string;
  name: string;
  unlockLevel: number;
  summary: string;
  features: RulesFeatureDto[];
}

export interface ClassDto {
  id: string;
  name: string;
  source: RuleSource;
  hitDie: 6 | 8 | 10 | 12;
  keyStats: readonly AbilityKey[];
  savingThrowProficiencies: readonly AbilityKey[];
  spellcastingAbility: 'INT' | 'WIS' | 'CHA' | null;
  spellSlotRecovery: 'long_rest' | 'short_rest' | 'none';
  unarmoredDefenseAbility: 'CON' | 'WIS' | null;
  lore: string;
  artworkKey: string | null;
  features: RulesFeatureDto[];
  subclasses: SubclassDto[];
  choices: RulesChoiceGroupDto[];
}

export interface SpellDto {
  id: string;
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  duration: string;
  components: string;
  classIds: string[];
  description: string;
  source: RuleSource;
}

export type AlignmentCode = 'LG' | 'NG' | 'CG' | 'LN' | 'TN' | 'CN' | 'LE' | 'NE' | 'CE';

export interface StoryDto {
  useAlignment: boolean;
  alignment: AlignmentCode | null;
  hair: string;
  skin: string;
  eyes: string;
  height: string;
  age: string;
  gender: string;
  backstory: string;
}

export interface BackgroundDto {
  id: string;
  name: string;
  source: RuleSource;
  originFeatName: string;
  originLore: string;
  features: RulesFeatureDto[];
  abilityBonusOptions: readonly AbilityKey[];
  skillProficiencies: string[];
  choices: RulesChoiceGroupDto[];
}

export type ItemCategory = 'weapon' | 'armor' | 'shield' | 'gear';

export type ArmorType = 'light' | 'medium' | 'heavy';

export interface ItemDto {
  id: string;
  name: string;
  category: ItemCategory;
  weightLb: number;
  costGp: number;
  summary: string;
  armorClassBase?: number;
  armorType?: ArmorType;
  acBonus?: number;
  damageDice?: string;
  damageType?: string;
  mastery?: string;
  source: RuleSource;
}

export interface InventoryEntry {
  item: ItemDto;
  quantity: number;
  equipped: boolean;
}

export type AbilityGenerationMode = 'standard' | 'point-buy' | 'manual';

export interface CreateCharacterDto {
  name: string;
  level: number;
  speciesIndex: string;
  subspeciesIndex: string | null;
  classIndex: string;
  subclassIndex: string | null;
  backgroundIndex: string;
  abilityMode?: AbilityGenerationMode;
  bio: CharacterBioInput;
  abilityScores: AbilityScoreInput[];
}

export interface CharacterDto {
  id: string;
  userId: string;
  name: string;
  level: number;
  speciesIndex: string;
  subspeciesIndex: string | null;
  classIndex: string;
  subclassIndex: string | null;
  backgroundIndex: string;
  abilityMode?: AbilityGenerationMode;
  bio: CharacterBioInput;
  abilityScores: AbilityScoreInput[];
  liveState: CharacterLiveState;
  createdAt: string;
  updatedAt: string;
}

export interface ApiErrorResponse {
  error: string;
  message?: string;
  details?: unknown;
}
