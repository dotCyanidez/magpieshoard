export type AbilityKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'WIS' | 'CHA';

export const ABILITY_KEYS: readonly AbilityKey[] = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

export type RuleSource = 'srd-2024' | 'homebrew';

export type HomebrewType = 'species' | 'class' | 'subclass' | 'background' | 'item' | 'feat';

export type CreatureRole = 'wildshape' | 'familiar' | 'companion';

export type RechargeType = 'short_rest' | 'long_rest' | 'passive';

export type ItemCategory = 'weapon' | 'armor' | 'shield' | 'gear' | 'pack' | 'tool';

export type ArmorType = 'light' | 'medium' | 'heavy' | 'shield';

export type SkillKey =
  | 'acrobatics'
  | 'animal_handling'
  | 'arcana'
  | 'athletics'
  | 'deception'
  | 'history'
  | 'insight'
  | 'intimidation'
  | 'investigation'
  | 'medicine'
  | 'nature'
  | 'perception'
  | 'performance'
  | 'persuasion'
  | 'religion'
  | 'sleight_of_hand'
  | 'stealth'
  | 'survival';

export type ProficiencyLevel = 'none' | 'half' | 'proficient' | 'expertise';

export const PROFICIENCY_LEVELS: readonly ProficiencyLevel[] = [
  'none',
  'half',
  'proficient',
  'expertise',
];

export interface AbilityScoreInput {
  ability: AbilityKey;
  baseScore: number; // 8..15 (Point Buy)
  bonus: number; // 0..2 (2024 Background)
  otherModifier: number; // -10..10
  overrideScore: number | null; // 1..30
}

export interface AbilityScoreEntry {
  base: number; // 8..15 (Point Buy)
  bonus: number; // 0..2 (2024 Background)
  otherModifier: number; // -10..10
  overrideScore: number | null; // 1..30
}

export type AbilityScoresMap = Record<AbilityKey, AbilityScoreEntry>;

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
  pp: number;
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
  /** Minimum character level before this option may be picked (e.g. an Eldritch Invocation prerequisite). Defaults to 1. */
  levelRequired?: number;
  /** Repeatable options (e.g. the Ability Score Improvement feat) may be picked by several groups in the same pool. */
  repeatable?: boolean;
  detailSummary?: string;
  detailDescription?: string;
}

export interface RulesChoiceGroupDto {
  id: string;
  label: string;
  count: number;
  required?: boolean;
  placeholder?: string;
  options: RulesChoiceOptionDto[];
  /** Character level at which this choice becomes available. Defaults to 1 (class groups) or the subclass unlock level (subclass groups). */
  levelRequired?: number;
  /** Groups sharing a poolId cannot pick the same non-repeatable option twice. */
  poolId?: string;
  /** Name of the class or subclass feature that grants this choice (e.g. "Weapon Mastery"). */
  sourceFeature?: string;
}

export type SpellcastingProgression = 'full' | 'half' | 'pact' | 'none';

export type FeatCategory = 'origin' | 'general' | 'fighting_style' | 'epic_boon';

export interface SpeciesDto {
  id: string;
  name: string;
  source: RuleSource;
  speedFt: number;
  size: string;
  lore: string;
  artworkKey: string | null;
  bonusHpPerLevel?: number;
  languages?: string[];
  features: RulesFeatureDto[];
  choices: RulesChoiceGroupDto[];
}

export interface SubclassDto {
  id: string;
  name: string;
  unlockLevel: number;
  summary: string;
  features: RulesFeatureDto[];
  /** Choices granted by subclass features (e.g. Hunter's Prey). */
  choices?: RulesChoiceGroupDto[];
}

export interface ClassDto {
  id: string;
  name: string;
  source: RuleSource;
  hitDie: 6 | 8 | 10 | 12;
  keyStats: readonly AbilityKey[];
  savingThrowProficiencies: readonly AbilityKey[];
  weaponProficiencies?: string[];
  armorTraining?: string[];
  spellcastingAbility: 'INT' | 'WIS' | 'CHA' | null;
  spellSlotRecovery: 'long_rest' | 'short_rest' | 'none';
  spellcastingProgression?: SpellcastingProgression;
  unarmoredDefenseAbility: 'CON' | 'WIS' | null;
  lore: string;
  artworkKey: string | null;
  features: RulesFeatureDto[];
  subclasses: SubclassDto[];
  choices: RulesChoiceGroupDto[];
}

export interface FeatDto {
  id: string;
  name: string;
  category: FeatCategory;
  repeatable: boolean;
  summary: string;
  description: string;
  source: RuleSource;
}

/** A chapter of the Rules page (e.g. Conditions, Combat). */
export interface RulesChapterDto {
  id: string;
  name: string;
}

/** One step of a rules scale, e.g. `{ value: '15', label: 'Medium' }` for Difficulty Class. */
export interface RulesScaleEntryDto {
  value: string;
  label: string;
}

/** A quick-reference rule card (e.g. Advantage, Death saves). */
export interface RulesTopicDto {
  id: string;
  chapterId: string;
  name: string;
  /** Short glanceable number or tag shown next to the name, e.g. `DC 10`. */
  keyValue: string;
  summary: string;
  details: string[];
  scale?: RulesScaleEntryDto[];
}

/** One effect of a condition, e.g. `{ label: 'Speed 0', text: '...' }`. */
export interface RulesEffectDto {
  label: string;
  text: string;
}

export interface RulesConditionDto {
  id: string;
  name: string;
  summary: string;
  effects: RulesEffectDto[];
  howItEnds: string;
}

export interface RulesActionDto {
  id: string;
  name: string;
  summary: string;
}

/** The full SRD 5.2 rules reference served to the Rules page. */
export interface RulesReferenceDto {
  source: RuleSource;
  chapters: RulesChapterDto[];
  topics: RulesTopicDto[];
  conditions: RulesConditionDto[];
  actions: RulesActionDto[];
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
  higherLevels?: string;
  source: RuleSource;
}

export interface ItemPropertiesDto {
  damage?: string | null;
  acBase?: number | null;
  armorType?: ArmorType | null;
  maxDexBonus?: number | null;
  mastery?: string | null;
  tooltip?: string;
}

export type WeaponCategory = 'simple' | 'martial';

export interface ItemDto {
  id: string;
  name: string;
  category: ItemCategory;
  source: RuleSource;
  weightLb: number;
  properties?: ItemPropertiesDto;
  costGp?: number;
  summary?: string;
  armorClassBase?: number;
  armorType?: ArmorType;
  acBonus?: number;
  damageDice?: string;
  damageType?: string;
  mastery?: string;
  weaponCategory?: WeaponCategory;
  weaponProperties?: string[];
  rangeDisplay?: string;
}

export interface InventoryEntry {
  item: ItemDto;
  quantity: number;
  equipped: boolean;
}

export type AbilityGenerationMode = 'standard' | 'point-buy' | 'manual';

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

export interface CreateHomebrewRequest {
  type: HomebrewType;
  name: string;
  shortDescription?: string;
  description: string;
  templateSourceId?: string | null;
  payload: Record<string, unknown>;
}

export interface HomebrewEntryDto extends CreateHomebrewRequest {
  id: string;
  ownerUserId: string;
  source: 'homebrew';
  createdAt: string;
  updatedAt: string;
}

export interface EquipmentEntry {
  itemId: string;
  name: string;
  quantity: number;
  equipped: boolean;
  category: ItemCategory;
  weightLb: number;
  damage?: string | null;
  acBase?: number | null;
  armorType?: ArmorType | null;
  maxDexBonus?: number | null;
  mastery?: string | null;
  tooltip?: string;
}

export interface CurrencyDto {
  pp: number;
  gp: number;
  sp: number;
  cp: number;
}

export type SavingThrowOverrideValue = boolean | ProficiencyLevel;

export type SavingThrowOverridesDto = Partial<Record<AbilityKey, SavingThrowOverrideValue>>;

export type SkillProficiencyOverridesDto = Partial<Record<SkillKey, ProficiencyLevel>>;

export interface DeathSavesDto {
  successes: number;
  failures: number;
}

export interface LiveStateDto {
  currentHp: number;
  tempHp: number;
  expendedHitDice: number;
  deathSaves: DeathSavesDto;
  expendedSpellSlots: Record<string, number>;
  expendedFeatures: Record<string, number>;
  savingThrowProficiencyOverrides: SavingThrowOverridesDto;
  skillProficiencyOverrides?: SkillProficiencyOverridesDto;
  currency: CurrencyDto;
  creatureFavorites?: Record<string, boolean>;
}

export interface PartialLiveStateDto {
  currentHp?: number;
  tempHp?: number;
  expendedHitDice?: number;
  deathSaves?: Partial<DeathSavesDto>;
  expendedSpellSlots?: Record<string, number>;
  expendedFeatures?: Record<string, number>;
  savingThrowProficiencyOverrides?: SavingThrowOverridesDto;
  skillProficiencyOverrides?: SkillProficiencyOverridesDto;
  currency?: CurrencyDto;
  creatureFavorites?: Record<string, boolean>;
}

export interface CharacterChoicesDto {
  speciesChoices: Record<string, string[]>;
  classChoices: Record<string, string[]>;
  backgroundChoices: Record<string, string[]>;
  subclassId?: string | null;
}

export interface CharacterSpellsDto {
  knownSpellIds: string[];
  preparedSpellIds: string[];
}

export interface CreatureActionDto {
  name: string;
  description: string;
}

export interface CharacterCreatureDto {
  monsterId: string;
  name: string;
  role: CreatureRole;
  size: string;
  creatureType: string;
  armorClass: number;
  hitPoints: number;
  speed: string;
  challengeRating: string;
  isFavorite: boolean;
  summary?: string;
  actions?: CreatureActionDto[];
}

export interface DerivedAbilityDto {
  totalScore: number;
  modifier: number;
}

export interface DerivedSavingThrowDto {
  bonus: number;
  proficient: boolean;
  halfProficient?: boolean;
  expertise?: boolean;
  proficiencyLevel?: ProficiencyLevel;
}

export interface DerivedSkillDto {
  bonus: number;
  proficient: boolean;
  halfProficient?: boolean;
  expertise: boolean;
  proficiencyLevel?: ProficiencyLevel;
  ability: AbilityKey;
}

export interface PassiveSensesDto {
  perception: number;
  investigation: number;
  insight: number;
}

export interface DerivedCharacterStatsDto {
  proficiencyBonus: number;
  maxHp: number;
  armorClass: number;
  initiative: number;
  speedFt: number;
  totalWeightLb: number;
  abilities: Record<AbilityKey, DerivedAbilityDto>;
  savingThrows: Record<AbilityKey, DerivedSavingThrowDto>;
  skills: Record<SkillKey, DerivedSkillDto>;
  passiveSenses: PassiveSensesDto;
  spellSaveDc: number | null;
  spellAttackBonus: number | null;
  spellSlotsMax: Record<string, number>;
}

export type HpCalculationMode = 'fixed' | 'rolled';
export type HpRollsMap = Record<string, number>;

export interface CreateCharacterRequest {
  name: string;
  speciesId: string;
  classId: string;
  level: number;
  backgroundId: string;
  campaignId?: string | null;
  abilityMode?: AbilityGenerationMode;
  hpMode?: HpCalculationMode;
  hpRolls?: HpRollsMap;
  choices: CharacterChoicesDto;
  abilityScores: AbilityScoresMap;
  story: StoryDto;
  equipment: EquipmentEntry[];
  spells: CharacterSpellsDto;
  currency?: CurrencyDto;
  creatures?: CharacterCreatureDto[];
}

export interface CharacterSummaryDto {
  id: string;
  name: string;
  speciesId: string;
  speciesName: string;
  classId: string;
  className: string;
  level: number;
  backgroundId: string;
  backgroundName: string;
  campaignId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CharacterDetailDto extends CreateCharacterRequest {
  id: string;
  userId: string;
  ownerDisplayName?: string;
  liveState: LiveStateDto;
  derived: DerivedCharacterStatsDto;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCharacterDto {
  name: string;
  level: number;
  speciesIndex: string;
  subspeciesIndex: string | null;
  classIndex: string;
  subclassIndex: string | null;
  backgroundIndex: string;
  campaignId?: string | null;
  abilityMode?: AbilityGenerationMode;
  hpMode?: HpCalculationMode;
  hpRolls?: HpRollsMap;
  bio: CharacterBioInput;
  abilityScores: AbilityScoreInput[];
  choices?: CharacterChoicesDto;
  spells?: CharacterSpellsDto;
  equipment?: EquipmentEntry[];
  currency?: CurrencyDto;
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
  hpMode?: HpCalculationMode;
  hpRolls?: HpRollsMap;
  bio: CharacterBioInput;
  abilityScores: AbilityScoreInput[];
  liveState: CharacterLiveState;
  createdAt: string;
  updatedAt: string;
}

export interface PatchLiveStateRequest {
  level?: number;
  liveState?: PartialLiveStateDto;
  equipment?: EquipmentEntry[];
  spells?: Partial<CharacterSpellsDto>;
}

export interface RestRequest {
  restType: 'short' | 'long';
  hitDiceSpent?: number;
  hitDiceHealed?: number;
}

export interface DerivedWeaponActionDto {
  itemId: string;
  name: string;
  attackBonus: number;
  damageDisplay: string;
  mastery: string | null;
  tooltip: string;
}

export interface ClassifiedActionFeaturesDto {
  actions: RulesFeatureDto[];
  bonusActions: RulesFeatureDto[];
}

export type GlossaryCategory = 'property' | 'damage' | 'skill' | 'condition' | 'rule' | 'mastery';

export interface GlossaryStatDto {
  label: string;
  value: string;
}

export interface GlossaryCollapsibleDto {
  title: string;
  summary: string;
  content: string;
}

export interface GlossaryEntryDto {
  id: string;
  name: string;
  category: GlossaryCategory;
  subtitle: string;
  stats: GlossaryStatDto[];
  summary: string;
  description: string;
  collapsibles?: GlossaryCollapsibleDto[];
  relatedTerms?: string[];
  source: RuleSource;
}

export type RulesLens = 'live' | 'builder' | 'campaign' | 'archive';

export type ArchiveSection = 'Rules' | 'Official Content';

export type OfficialContentCategory =
  | 'Weapons & Armour'
  | 'Spells'
  | 'Classes & Subclasses'
  | 'Species'
  | 'Feats & Backgrounds'
  | 'Monsters'
  | 'Items';

export type CodexCategory =
  | 'Rules'
  | OfficialContentCategory
  | 'Properties'
  | 'Damage'
  | 'Features'
  | 'Classes'
  | 'Backgrounds';

export interface CodexLevelTableDto {
  columns: string[];
  rows: string[][];
}

export type ProficiencyGroup = 'Weapons' | 'Armor' | 'Skills' | 'Saving Throws' | 'Languages';

export interface ProficiencyChipDto {
  id: string;
  label: string;
  group: ProficiencyGroup;
  targetEntryId: string;
}

export interface CodexWeaponPropertyLinkDto {
  label: string;
  entryId: string | null;
}

export interface CodexWeaponRowDto {
  id: string;
  name: string;
  damageType: string;
  damageTypeEntryId: string | null;
  properties: CodexWeaponPropertyLinkDto[];
}

export interface CodexArticleDto {
  id: string;
  title: string;
  subtitle: string;
  category: CodexCategory | 'Proficiency';
  archiveSection?: ArchiveSection;
  sourceLabel?: string;
  tag: string;
  stats: GlossaryStatDto[];
  description: string;
  higherLevels?: string;
  levelTable?: CodexLevelTableDto;
  parentClassId?: string;
  isSubclass?: boolean;
  weaponRows?: CodexWeaponRowDto[];
  collapsibles: GlossaryCollapsibleDto[];
  relatedTerms?: string[];
}

export interface ArchiveCategoryCardDto {
  id: string;
  num: string;
  title: string;
  description: string;
  targetSection?: ArchiveSection;
  targetCategory: CodexCategory | 'All';
  firstEntryId: string | null;
}

export interface ApiErrorResponse {
  error: string;
  message?: string;
  details?: unknown;
}

// ============================================================================
// Campaigns (Løsning 1: Private Invite Link & QR Code)
// ============================================================================

export type CampaignMemberRole = 'dm' | 'player';
export type AttendanceStatus = 'present' | 'not_present' | 'sick_event';

export interface CreateCampaignRequest {
  name: string;
  description?: string;
  sharedHomebrewEnabled: boolean;
  attendanceEnabled: boolean;
  allowPlayersViewSheets: boolean;
}

export type UpdateCampaignRequest = CreateCampaignRequest;

export interface CampaignSummaryDto {
  id: string;
  name: string;
  description: string;
  dmUserId: string;
  dmDisplayName: string;
  userRole: CampaignMemberRole;
  playerCount: number;
  sharedHomebrewEnabled: boolean;
  attendanceEnabled: boolean;
  allowPlayersViewSheets: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignMemberDto {
  userId: string;
  displayName: string;
  role: CampaignMemberRole;
  joinedAt: string;
}

export interface CampaignCharacterDto {
  id: string;
  userId: string;
  ownerDisplayName: string;
  name: string;
  level: number;
  speciesId: string;
  speciesName: string;
  classId: string;
  className: string;
  subclassId: string | null;
  subclassName: string | null;
  canView: boolean;
  canEdit: boolean;
  canRemove: boolean;
}

export interface CampaignNoteDto {
  id: string;
  campaignId: string;
  authorUserId: string;
  authorDisplayName: string;
  title: string;
  content: string;
  isPrivate: boolean;
  canEdit: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCampaignNoteRequest {
  title: string;
  content: string;
  isPrivate: boolean;
}

export type UpdateCampaignNoteRequest = CreateCampaignNoteRequest;

export interface AttendanceEntryDto {
  userId: string;
  displayName: string;
  status: AttendanceStatus;
}

export interface AttendanceSessionDto {
  id: string;
  campaignId: string;
  sessionDate: string;
  presentCount: number;
  totalCount: number;
  entries: AttendanceEntryDto[];
  createdAt: string;
}

export interface CreateAttendanceSessionRequest {
  sessionDate?: string;
  entries: Array<{
    userId: string;
    status: AttendanceStatus;
  }>;
}

export interface AssignCampaignCharacterRequest {
  characterId: string;
}

export interface CampaignInvitePreviewDto {
  id: string;
  name: string;
  description: string;
  dmDisplayName: string;
  playerCount: number;
  sharedHomebrewEnabled: boolean;
  alreadyMember: boolean;
}

export interface CampaignDetailDto extends CampaignSummaryDto {
  inviteCode: string;
  members: CampaignMemberDto[];
  characters: CampaignCharacterDto[];
  notes: CampaignNoteDto[];
}
