export type TourStepRouteKey =
  | 'species-grid'
  | 'species-detail'
  | 'class-grid'
  | 'class-detail'
  | 'background'
  | 'abilities'
  | 'equipment'
  | 'summary';

export type TourPlacement = 'right' | 'left' | 'bottom' | 'top';

export interface TourStop {
  id: string;
  routeKey: TourStepRouteKey;
  chapterLabel: string;
  targetSelector: string;
  title: string;
  body: string;
  tip?: string;
  preferredPlacement?: TourPlacement;
}

export const TOUR_STOPS: readonly TourStop[] = Object.freeze([
  // Chapter I — Species
  {
    id: 'species-grid',
    routeKey: 'species-grid',
    chapterLabel: 'Chapter I · Species',
    targetSelector: '[data-tour="species-grid"]',
    title: 'Choose Your Species (Fantasy Ancestry)',
    body: 'Your Species is your character’s fantasy ancestry — like Human, Elf, Dwarf, or Dragonborn. Each one grants natural traits such as night vision or extra toughness.',
    tip: 'Click any species card right now to inspect it — there are no wrong choices!',
    preferredPlacement: 'top',
  },
  {
    id: 'species-features',
    routeKey: 'species-detail',
    chapterLabel: 'Chapter I · Species',
    targetSelector: '[data-tour="species-features"]',
    title: 'Explore Your Natural Traits',
    body: 'These are the abilities your character is born with. Click any trait row to expand it and read what it does in plain English.',
    preferredPlacement: 'right',
  },
  {
    id: 'species-choices',
    routeKey: 'species-detail',
    chapterLabel: 'Chapter I · Species',
    targetSelector: '[data-tour="species-choices"]',
    title: 'Pick Your Species Choices',
    body: 'Some species let you choose an extra trained skill, feat, or magical lineage. Open a dropdown and hover over any option to see a helpful gold tip.',
    preferredPlacement: 'left',
  },
  {
    id: 'species-continue',
    routeKey: 'species-detail',
    chapterLabel: 'Chapter I · Species',
    targetSelector: '[data-tour="species-continue"]',
    title: 'Move On to Your Class',
    body: 'Once you have picked every required dropdown choice, this gold button unlocks so you can move to Chapter II: Class.',
    preferredPlacement: 'left',
  },

  // Chapter II — Class
  {
    id: 'class-grid',
    routeKey: 'class-grid',
    chapterLabel: 'Chapter II · Class',
    targetSelector: '[data-tour="class-grid"]',
    title: 'Choose Your Class (Your Calling)',
    body: 'Your Class is how your hero adventures — whether swinging steel as a Fighter, defending allies as a Paladin, sneaking as a Rogue, or casting magic as a Wizard.',
    tip: 'Click any class card to preview its abilities and lore.',
    preferredPlacement: 'top',
  },
  {
    id: 'class-level',
    routeKey: 'class-detail',
    chapterLabel: 'Chapter II · Class',
    targetSelector: '[data-tour="class-level"]',
    title: 'Starting Character Level',
    body: 'Almost every new campaign begins at Level 1. Leave this at Level 1 unless your Dungeon Master tells your group to start at a higher level.',
    preferredPlacement: 'bottom',
  },
  {
    id: 'class-features',
    routeKey: 'class-detail',
    chapterLabel: 'Chapter II · Class',
    targetSelector: '[data-tour="class-features"]',
    title: 'Class Features, Hit Points & Saves',
    body: 'This panel lists your class’s signature powers, how much health you gain each level, and which Saving Throws you are trained in to resist danger.',
    preferredPlacement: 'right',
  },
  {
    id: 'class-choices',
    routeKey: 'class-detail',
    chapterLabel: 'Chapter II · Class',
    targetSelector: '[data-tour="class-choices"]',
    title: 'Pick Your Trained Skills',
    body: 'Choose the skills your character practiced before adventuring. Being trained (proficient) lets you add an extra bonus whenever you test that skill with your physical dice.',
    preferredPlacement: 'left',
  },

  // Chapter III — Background & Story
  {
    id: 'background-origin',
    routeKey: 'background',
    chapterLabel: 'Chapter III · Background',
    targetSelector: '[data-tour="background-origin"]',
    title: 'Pick Your Origin & Stat Bonuses',
    body: 'Your Background is who your character was before becoming an adventurer (like a Soldier or Sage). Pick an Origin, then choose which abilities receive your starting bonus points.',
    preferredPlacement: 'left',
  },
  {
    id: 'adventurer-name',
    routeKey: 'background',
    chapterLabel: 'Chapter III · Background',
    targetSelector: '[data-tour="adventurer-name"]',
    title: 'Name Your Adventurer',
    body: 'Give your hero a memorable name right here! You can edit it anytime from the top bar while building your character.',
    preferredPlacement: 'bottom',
  },
  {
    id: 'background-story',
    routeKey: 'background',
    chapterLabel: 'Chapter III · Background',
    targetSelector: '[data-tour="background-story"]',
    title: 'Your Story & Optional Alignment',
    body: 'Add optional appearance details or write a short backstory. Alignment is off by default — only switch it to Yes if your group uses it at the table.',
    preferredPlacement: 'left',
  },

  // Chapter IV — Abilities
  {
    id: 'abilities-methods',
    routeKey: 'abilities',
    chapterLabel: 'Chapter IV · Abilities',
    targetSelector: '[data-tour="abilities-methods"]',
    title: 'Pick How to Set Your 6 Core Stats',
    body: 'Choose Standard Array to assign the classic 8–15 set across your stats, Point Buy (27) to customize your stats with a fair budget, or Manual / Physical to enter scores from your physical dice at the table.',
    tip: 'New to D&D? Pick Standard Array and assign 15 and 14 to your class’s gold Key Stats!',
    preferredPlacement: 'bottom',
  },
  {
    id: 'ability-modifier',
    routeKey: 'abilities',
    chapterLabel: 'Chapter IV · Abilities',
    targetSelector: '[data-tour="ability-modifier"]',
    title: 'Your Modifier — The Number You Add to Physical Dice',
    body: 'This big gold number is the most important stat during play! Whenever your Dungeon Master asks for a Strength check or attack, you add this modifier to your physical 20-sided die result.',
    preferredPlacement: 'right',
  },
  {
    id: 'ability-key-stat',
    routeKey: 'abilities',
    chapterLabel: 'Chapter IV · Abilities',
    targetSelector: '[data-tour="ability-key-stat"]',
    title: 'Follow the Gold Key Stat Stars',
    body: 'Not sure which stats to prioritize? Focus your highest numbers on cards marked ★ Typical Key Stat — those power your chosen class’s attacks, health, or spells.',
    preferredPlacement: 'right',
  },
  {
    id: 'ability-stepper',
    routeKey: 'abilities',
    chapterLabel: 'Chapter IV · Abilities',
    targetSelector: '[data-tour="ability-stepper"]',
    title: 'Pick Base Scores & Watch Your Budget',
    body: 'Open the score selector to pick a base score — each option shows how many points it costs or refunds out of your 27-point budget, and your Total Score updates live.',
    preferredPlacement: 'right',
  },
  {
    id: 'ability-bonus',
    routeKey: 'abilities',
    chapterLabel: 'Chapter IV · Abilities',
    targetSelector: '[data-tour="ability-bonus"]',
    title: 'Automatic Background Bonuses',
    body: 'Hover over Bonus ⓘ to see the extra stat points coming from your Background. They are added automatically on top of your Base Score.',
    preferredPlacement: 'left',
  },

  // Chapter V — Equipment
  {
    id: 'equipment-options',
    routeKey: 'equipment',
    chapterLabel: 'Chapter V · Equipment',
    targetSelector: '[data-tour="equipment-options"]',
    title: 'Starter Kit (Option A) vs. Starting Gold (Option B)',
    body: 'Option A gives you a ready-to-play kit of armor, weapons, and supplies — strongly recommended for first-time players. Option B gives you extra gold coins to buy custom gear instead.',
    preferredPlacement: 'bottom',
  },
  {
    id: 'equipment-inventory',
    routeKey: 'equipment',
    chapterLabel: 'Chapter V · Equipment',
    targetSelector: '[data-tour="equipment-inventory"]',
    title: 'Inventory, Carry Weight & Gear Search',
    body: 'Review everything you are carrying and your total weight here. Need extra rope, a shield, or tools? Open the searchable + Add Adventuring Gear dropdown below.',
    preferredPlacement: 'top',
  },

  // Chapter VI — Summary
  {
    id: 'summary-combat',
    routeKey: 'summary',
    chapterLabel: 'Chapter VI · Summary',
    targetSelector: '[data-tour="summary-combat"]',
    title: 'Your Tabletop Combat Cheat Sheet',
    body: 'Here are your ready-to-play numbers: AC is how hard you are to hit, MAX HP is your health, INIT boosts your turn order, SPEED is how far you move, and PROF is your training bonus.',
    preferredPlacement: 'bottom',
  },
  {
    id: 'summary-finish',
    routeKey: 'summary',
    chapterLabel: 'Chapter VI · Summary',
    targetSelector: '[data-tour="summary-finish"]',
    title: 'Save Your Hero & Start Playing!',
    body: 'Click Finish & Open Character Sheet to save your character to your hoard. If you are not signed in yet, your hero is kept safe automatically while you sign in or create an account.',
    preferredPlacement: 'left',
  },
]);

export function matchTourRouteKey(pathname: string): TourStepRouteKey | null {
  const clean = pathname.replace(/\/+$/, '');
  if (clean === '/builder/species') return 'species-grid';
  if (clean.startsWith('/builder/species/')) return 'species-detail';
  if (clean === '/builder/class') return 'class-grid';
  if (clean.startsWith('/builder/class/')) return 'class-detail';
  if (clean === '/builder/background') return 'background';
  if (clean === '/builder/abilities') return 'abilities';
  if (clean === '/builder/equipment') return 'equipment';
  if (clean === '/builder/summary') return 'summary';
  return null;
}
