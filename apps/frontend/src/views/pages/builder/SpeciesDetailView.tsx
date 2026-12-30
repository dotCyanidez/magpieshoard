import type { RulesChoiceOptionDto, SpeciesDto, SpellDto } from '@magpies-hoard/domain';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { ChoiceDropdown } from '../../components/ChoiceDropdown';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';
import { SmartScrollBody } from '../../components/SmartScrollBody';

const SPECIES_ART: Record<string, string> = {
  human: '/assets/species-human.png',
  elf: '/assets/species-elf.png',
  orc: '/assets/species-orc.png',
  dwarf: '/assets/species-dwarf.png',
  tiefling: '/assets/species-tiefling.png',
  dragonborn: '/assets/species-dragonborn.png',
};

const SKILLED_ALL_SKILLS: readonly RulesChoiceOptionDto[] = [
  {
    id: 'acrobatics',
    label: 'Acrobatics (Skill)',
    tooltip: 'DEX skill · Balance, stunts, and staying on your feet.',
  },
  {
    id: 'animal-handling',
    label: 'Animal Handling (Skill)',
    tooltip: 'WIS skill · Calm or guide domesticated animals and mounts.',
  },
  {
    id: 'arcana',
    label: 'Arcana (Skill)',
    tooltip: 'INT skill · Recall lore about spells, magic items, and planes.',
  },
  {
    id: 'athletics',
    label: 'Athletics (Skill)',
    tooltip: 'STR skill · Climb, jump, swim, or overpower obstacles.',
  },
  {
    id: 'deception',
    label: 'Deception (Skill)',
    tooltip: 'CHA skill · Convincingly hide the truth in speech or action.',
  },
  {
    id: 'history',
    label: 'History (Skill)',
    tooltip: 'INT skill · Recall historical events, kingdoms, and legends.',
  },
  {
    id: 'insight',
    label: 'Insight (Skill)',
    tooltip: 'WIS skill · Read body language and discern true intentions.',
  },
  {
    id: 'intimidation',
    label: 'Intimidation (Skill)',
    tooltip: 'CHA skill · Influence others through threats or force.',
  },
  {
    id: 'investigation',
    label: 'Investigation (Skill)',
    tooltip: 'INT skill · Search for clues and make deductions.',
  },
  {
    id: 'medicine',
    label: 'Medicine (Skill)',
    tooltip: 'WIS skill · Stabilize dying allies and diagnose ailments.',
  },
  {
    id: 'nature',
    label: 'Nature (Skill)',
    tooltip: 'INT skill · Recall lore about terrain, flora, fauna, and weather.',
  },
  {
    id: 'perception',
    label: 'Perception (Skill)',
    tooltip: 'WIS skill · Spot hidden creatures, traps, and subtle details.',
  },
  {
    id: 'performance',
    label: 'Performance (Skill)',
    tooltip: 'CHA skill · Entertain an audience through music, acting, or story.',
  },
  {
    id: 'persuasion',
    label: 'Persuasion (Skill)',
    tooltip: 'CHA skill · Influence others with tact and diplomacy.',
  },
  {
    id: 'religion',
    label: 'Religion (Skill)',
    tooltip: 'INT skill · Recall lore about deities, rites, and holy symbols.',
  },
  {
    id: 'sleight-of-hand',
    label: 'Sleight of Hand (Skill)',
    tooltip: 'DEX skill · Legerdemain, pickpocketing, and concealing items.',
  },
  {
    id: 'stealth',
    label: 'Stealth (Skill)',
    tooltip: 'DEX skill · Move quietly and stay hidden from danger.',
  },
  {
    id: 'survival',
    label: 'Survival (Skill)',
    tooltip: 'WIS skill · Track quarry, forage, and navigate the wilds.',
  },
];

const SKILLED_ALL_TOOLS: readonly RulesChoiceOptionDto[] = [
  {
    id: 'alchemists-supplies',
    label: "Alchemist's Supplies (Tool)",
    tooltip: 'Artisan tool · Brew potions, acid, and alchemical mixtures.',
  },
  {
    id: 'brewers-supplies',
    label: "Brewer's Supplies (Tool)",
    tooltip: 'Artisan tool · Brew ales, purify water, and inspect drinks.',
  },
  {
    id: 'calligraphers-supplies',
    label: "Calligrapher's Supplies (Tool)",
    tooltip: 'Artisan tool · Fine lettering, scrolls, and inkcraft.',
  },
  {
    id: 'carpenters-tools',
    label: "Carpenter's Tools (Tool)",
    tooltip: 'Artisan tool · Build or repair wooden structures.',
  },
  {
    id: 'cartographers-tools',
    label: "Cartographer's Tools (Tool)",
    tooltip: 'Artisan tool · Draft accurate maps and navigate.',
  },
  {
    id: 'cobblers-tools',
    label: "Cobbler's Tools (Tool)",
    tooltip: 'Artisan tool · Craft and modify boots and footwear.',
  },
  {
    id: 'cooks-utensils',
    label: "Cook's Utensils (Tool)",
    tooltip: 'Artisan tool · Prepare hearty meals and detect spoiled food.',
  },
  {
    id: 'disguise-kit',
    label: 'Disguise Kit (Tool)',
    tooltip: 'Kit · Cosmetics and props to alter your appearance.',
  },
  {
    id: 'forgery-kit',
    label: 'Forgery Kit (Tool)',
    tooltip: 'Kit · Replicate handwriting, seals, and official documents.',
  },
  {
    id: 'gaming-set',
    label: 'Gaming Set (Tool)',
    tooltip: 'Gaming set · Dice, playing cards, or board games.',
  },
  {
    id: 'glassblowers-tools',
    label: "Glassblower's Tools (Tool)",
    tooltip: 'Artisan tool · Shape glass vials, lenses, and containers.',
  },
  {
    id: 'herbalism-kit',
    label: 'Herbalism Kit (Tool)',
    tooltip: 'Kit · Identify herbs and craft antitoxins or healing potions.',
  },
  {
    id: 'jewelers-tools',
    label: "Jeweler's Tools (Tool)",
    tooltip: 'Artisan tool · Appraise and cut gems and jewelry.',
  },
  {
    id: 'leatherworkers-tools',
    label: "Leatherworker's Tools (Tool)",
    tooltip: 'Artisan tool · Craft leather armor, pouches, and tack.',
  },
  {
    id: 'masons-tools',
    label: "Mason's Tools (Tool)",
    tooltip: 'Artisan tool · Carve stone and spot weak points in masonry.',
  },
  {
    id: 'musical-instrument',
    label: 'Musical Instrument (Tool)',
    tooltip: 'Instrument · Perform music with a lute, flute, drum, or horn.',
  },
  {
    id: 'navigators-tools',
    label: "Navigator's Tools (Tool)",
    tooltip: 'Tool · Chart courses at sea and read the stars.',
  },
  {
    id: 'painters-supplies',
    label: "Painter's Supplies (Tool)",
    tooltip: 'Artisan tool · Paint portraits, murals, and emblems.',
  },
  {
    id: 'poisoners-kit',
    label: "Poisoner's Kit (Tool)",
    tooltip: 'Kit · Handle, identify, and apply poisons safely.',
  },
  {
    id: 'potters-tools',
    label: "Potter's Tools (Tool)",
    tooltip: 'Artisan tool · Shape clay vessels and ceramics.',
  },
  {
    id: 'smiths-tools',
    label: "Smith's Tools (Tool)",
    tooltip: 'Artisan tool · Forge and repair metal weapons and armor.',
  },
  {
    id: 'thieves-tools',
    label: "Thieves' Tools (Tool)",
    tooltip: 'Tool · Pick locks and disarm mechanical traps.',
  },
  {
    id: 'tinkers-tools',
    label: "Tinker's Tools (Tool)",
    tooltip: 'Artisan tool · Repair gadgets and small mechanical parts.',
  },
  {
    id: 'weavers-tools',
    label: "Weaver's Tools (Tool)",
    tooltip: 'Artisan tool · Weave cloth, banners, and fine garments.',
  },
  {
    id: 'woodcarvers-tools',
    label: "Woodcarver's Tools (Tool)",
    tooltip: 'Artisan tool · Carve arrows, figurines, and wooden gear.',
  },
];

const SKILLED_COMBINED_OPTIONS: readonly RulesChoiceOptionDto[] = [
  ...SKILLED_ALL_SKILLS,
  ...SKILLED_ALL_TOOLS,
];

const MAGIC_INITIATE_STAT_OPTIONS: readonly RulesChoiceOptionDto[] = [
  {
    id: 'INT',
    label: 'Intelligence',
    tooltip: 'Use Intelligence as your spellcasting modifier for these Magic Initiate spells.',
  },
  {
    id: 'WIS',
    label: 'Wisdom',
    tooltip: 'Use Wisdom as your spellcasting modifier for these Magic Initiate spells.',
  },
  {
    id: 'CHA',
    label: 'Charisma',
    tooltip: 'Use Charisma as your spellcasting modifier for these Magic Initiate spells.',
  },
];

const GRAPPLER_ASI_OPTIONS: readonly RulesChoiceOptionDto[] = [
  {
    id: '+1 STR',
    label: '+1 STR',
    tooltip: 'Increase your Strength score by 1 (to a maximum of 20).',
  },
  {
    id: '+1 DEX',
    label: '+1 DEX',
    tooltip: 'Increase your Dexterity score by 1 (to a maximum of 20).',
  },
];

const LINEAGE_GROUP_IDS = new Set([
  'elf-lineage',
  'tiefling-legacy',
  'dragonborn-ancestry',
  'gnome-lineage',
  'goliath-ancestry',
]);

export interface SpeciesDetailViewProps {
  speciesList: SpeciesDto[];
  selectedSpecies: SpeciesDto | null;
  speciesChoices: Record<string, string>;
  versatileFeatOptions?: RulesChoiceOptionDto[];
  versatileSpellsByClass?: Record<string, SpellDto[]>;
  homebrewLanguageOptions?: RulesChoiceOptionDto[];
  homebrewSubspeciesByParent?: Record<string, RulesChoiceOptionDto[]>;
  characterName: string;
  editingCharacterId?: string | null;
  canContinue: boolean;
  isLoading: boolean;
  onSelectSpecies: (speciesId: string) => void;
  onSetChoice: (groupId: string, optionId: string) => void;
  onLoadVersatileSpells?: (classId: 'cleric' | 'druid' | 'wizard') => void;
  onSetCharacterName: (name: string) => void;
}

export function SpeciesDetailView({
  speciesList,
  selectedSpecies,
  speciesChoices,
  versatileFeatOptions = [],
  versatileSpellsByClass = {},
  homebrewLanguageOptions = [],
  homebrewSubspeciesByParent = {},
  characterName,
  editingCharacterId = null,
  canContinue,
  isLoading,
  onSelectSpecies,
  onSetChoice,
  onLoadVersatileSpells,
  onSetCharacterName,
}: SpeciesDetailViewProps) {
  const { speciesId } = useParams<{ speciesId: string }>();
  const navigate = useNavigate();
  const [showMissing, setShowMissing] = useState(false);

  useEffect(() => {
    if (speciesId && speciesList.length > 0 && selectedSpecies?.id !== speciesId) {
      onSelectSpecies(speciesId);
    }
  }, [speciesId, speciesList.length, selectedSpecies?.id, onSelectSpecies]);

  useEffect(() => {
    if (canContinue && showMissing) setShowMissing(false);
  }, [canContinue, showMissing]);

  const activeSpecies =
    selectedSpecies ?? speciesList.find((item) => item.id === speciesId) ?? null;

  const selectedVersatileFeat = speciesChoices['human-origin-feat'] ?? '';
  const magicInitiateClass: 'cleric' | 'druid' | 'wizard' | null =
    selectedVersatileFeat === 'magic-initiate-cleric'
      ? 'cleric'
      : selectedVersatileFeat === 'magic-initiate-druid'
        ? 'druid'
        : selectedVersatileFeat === 'magic-initiate-wizard'
          ? 'wizard'
          : null;

  useEffect(() => {
    if (magicInitiateClass && onLoadVersatileSpells) {
      onLoadVersatileSpells(magicInitiateClass);
    }
  }, [magicInitiateClass, onLoadVersatileSpells]);

  const effectiveChoices = useMemo(() => {
    if (!activeSpecies) return [];
    const customSubs = homebrewSubspeciesByParent[activeSpecies.id.toLowerCase()] ?? [];
    let mergedSubsIntoExisting = false;

    const groups = activeSpecies.choices.map((group) => {
      if (group.id === 'human-origin-feat' && versatileFeatOptions.length > 0) {
        return { ...group, options: versatileFeatOptions };
      }
      if (group.id === 'species-language-1' || group.id === 'species-language-2') {
        const otherKey =
          group.id === 'species-language-1' ? 'species-language-2' : 'species-language-1';
        const otherSelected = speciesChoices[otherKey] ?? '';
        const allLangs = [...group.options];
        const seen = new Set(allLangs.map((o) => o.id));
        for (const extra of homebrewLanguageOptions) {
          if (!seen.has(extra.id)) {
            seen.add(extra.id);
            allLangs.push(extra);
          }
        }
        return {
          ...group,
          options: allLangs.filter((o) => !otherSelected || o.id !== otherSelected),
        };
      }
      if (customSubs.length > 0 && LINEAGE_GROUP_IDS.has(group.id)) {
        mergedSubsIntoExisting = true;
        return { ...group, options: [...group.options, ...customSubs] };
      }
      return group;
    });

    if (customSubs.length > 0 && !mergedSubsIntoExisting) {
      groups.unshift({
        id: `${activeSpecies.id}-subspecies`,
        label: 'Subspecies (Homebrew)',
        count: 1,
        required: false,
        options: customSubs,
      });
    }

    return groups;
  }, [
    activeSpecies,
    versatileFeatOptions,
    homebrewLanguageOptions,
    homebrewSubspeciesByParent,
    speciesChoices,
  ]);

  const missingChoices = useMemo(() => {
    const missing: string[] = [];
    for (const g of effectiveChoices) {
      if (g.required !== false && !speciesChoices[g.id]) {
        missing.push(g.label);
      }
    }
    if (selectedVersatileFeat === 'skilled') {
      if (!speciesChoices['human-skilled-1']) missing.push('Skilled Proficiency 1');
      if (!speciesChoices['human-skilled-2']) missing.push('Skilled Proficiency 2');
      if (!speciesChoices['human-skilled-3']) missing.push('Skilled Proficiency 3');
    } else if (selectedVersatileFeat === 'grappler') {
      if (!speciesChoices['human-grappler-asi']) missing.push('Grappler Ability Score');
    } else if (magicInitiateClass) {
      if (!speciesChoices['human-mi-stat']) missing.push('Spellcasting Ability');
      if (!speciesChoices['human-mi-cantrip-1']) missing.push('Cantrip 1');
      if (!speciesChoices['human-mi-cantrip-2']) missing.push('Cantrip 2');
      if (!speciesChoices['human-mi-spell-1']) missing.push('Level 1 Spell');
    }
    return missing;
  }, [effectiveChoices, speciesChoices, selectedVersatileFeat, magicInitiateClass]);

  const artUrl = activeSpecies ? SPECIES_ART[activeSpecies.id] : undefined;

  // Build filtered options for each of the 3 Skilled slots (exclude Skillful + other Skilled picks)
  const getSkilledOptionsForSlot = (slotKey: string): RulesChoiceOptionDto[] => {
    const taken = new Set<string>();
    if (speciesChoices['human-skill']) taken.add(speciesChoices['human-skill']);
    for (const other of ['human-skilled-1', 'human-skilled-2', 'human-skilled-3']) {
      if (other !== slotKey && speciesChoices[other]) {
        taken.add(speciesChoices[other]);
      }
    }
    return SKILLED_COMBINED_OPTIONS.filter((opt) => !taken.has(opt.id));
  };

  // Build Magic Initiate cantrip & level 1 spell options
  const miSpells = magicInitiateClass ? (versatileSpellsByClass[magicInitiateClass] ?? []) : [];
  const miCantripOptions: RulesChoiceOptionDto[] = miSpells
    .filter((s) => s.level === 0)
    .map((s) => ({
      id: s.id,
      label: s.name,
      tooltip: `${s.school} cantrip · ${s.castingTime} · ${s.range}`,
    }));
  const miLevel1Options: RulesChoiceOptionDto[] = miSpells
    .filter((s) => s.level === 1)
    .map((s) => ({
      id: s.id,
      label: s.name,
      tooltip: `Level 1 ${s.school} · ${s.castingTime} · ${s.range}`,
    }));

  const firstLanguageIdx = effectiveChoices.findIndex((g) => g.id === 'species-language-1');

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="species"
        characterName={characterName}
        onCharacterNameChange={onSetCharacterName}
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container">
        {isLoading && !activeSpecies && (
          <p className="mh-builder__status">Loading species details...</p>
        )}

        {!isLoading && !activeSpecies && (
          <p className="mh-builder__status">Species not found. Return to the Species Grid.</p>
        )}

        {activeSpecies && (
          <>
            <header className="mh-detail-header">
              <div>
                <p className="mh-chapter-eyebrow">CHAPTER I &nbsp;—&nbsp; SELECTED SPECIES</p>
                <h1 className="mh-builder__title">{activeSpecies.name}</h1>
              </div>
              <Link
                to={
                  editingCharacterId
                    ? `/builder/species?edit=${encodeURIComponent(editingCharacterId)}`
                    : '/builder/species'
                }
                className="mh-change-btn"
              >
                ← Change Species
              </Link>
            </header>

            <div className="mh-detail-3col mh-detail-3col--equal mh-detail-3col--locked">
              {/* Column 1: Scrollable Seamless Collapsible Species Features */}
              <section
                className="mh-panel mh-panel--scrollable"
                aria-label="Species features"
                data-tour="species-features"
              >
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">Species features</h2>
                  <p className="mh-panel__sub">Open a feature when you want the details.</p>
                </div>

                <SmartScrollBody tone="gold">
                  <div className="mh-feature-list">
                    <SeamlessCollapsible title="Creature Type" summary="Humanoid">
                      <p className="mh-feature-list__desc">
                        You are a Humanoid, affected by spells and effects targeting mortal folk.
                      </p>
                    </SeamlessCollapsible>
                    <SeamlessCollapsible
                      title="Size & Speed"
                      summary={`${activeSpecies.size} · Walking ${activeSpecies.speedFt} ft`}
                    >
                      <p className="mh-feature-list__desc">
                        Your size is {activeSpecies.size} and your base walking speed is{' '}
                        {activeSpecies.speedFt} feet.
                      </p>
                    </SeamlessCollapsible>
                    {activeSpecies.features.map((feature) => (
                      <SeamlessCollapsible
                        key={feature.id}
                        title={feature.name}
                        summary={feature.summary}
                      >
                        {feature.description.split(/\n{2,}/).map((para, idx) => (
                          <p
                            key={idx}
                            className="mh-feature-list__desc mh-feature-list__desc--spaced"
                          >
                            {para}
                          </p>
                        ))}
                      </SeamlessCollapsible>
                    ))}
                  </div>
                </SmartScrollBody>
              </section>

              {/* Column 2: Scrollable Interactive Choice Dropdowns with Gold Hover Tips */}
              <section
                className="mh-panel mh-panel--stretch mh-panel--scrollable"
                aria-label="Species choices"
                data-tour="species-choices"
              >
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">Your choices</h2>
                  <p className="mh-panel__sub">
                    Just the decisions your character needs. Fields marked{' '}
                    <span className="mh-required-star">*</span> are required.
                  </p>
                </div>

                <SmartScrollBody tone="gold">
                  {effectiveChoices.length === 0 ? (
                    <p className="mh-panel__muted">
                      {activeSpecies.name} has no extra choices required at Step I — all traits are
                      granted automatically!
                    </p>
                  ) : (
                    <div className="mh-choice-list">
                      {effectiveChoices.map((group, idx) => (
                        <div key={group.id} className="mh-choice-slot">
                          {idx === firstLanguageIdx && (
                            <p className="mh-choice-subnote">
                              <strong>Languages:</strong> Common (default) + choose 2 extra
                              languages below.
                            </p>
                          )}

                          <ChoiceDropdown
                            id={`choice-${group.id}`}
                            label={group.label}
                            value={speciesChoices[group.id] ?? ''}
                            options={group.options}
                            onChange={(optionId) => onSetChoice(group.id, optionId)}
                            highlightMissing={showMissing}
                            required={group.required !== false}
                            placeholder={group.placeholder}
                            showSelectedDetail
                          />

                          {/* Human Versatile -> Skilled: 3 non-duplicate skill/tool dropdowns */}
                          {group.id === 'human-origin-feat' &&
                            selectedVersatileFeat === 'skilled' && (
                              <div
                                className="mh-choice-subpanel"
                                aria-label="Skilled proficiencies"
                              >
                                <p className="mh-choice-subnote">
                                  Choose 3 skills or tools you are not already proficient in:
                                </p>
                                {(
                                  ['human-skilled-1', 'human-skilled-2', 'human-skilled-3'] as const
                                ).map((slotKey, sIdx) => (
                                  <ChoiceDropdown
                                    key={slotKey}
                                    id={`choice-${slotKey}`}
                                    label={`Skilled Proficiency ${sIdx + 1}`}
                                    value={speciesChoices[slotKey] ?? ''}
                                    options={getSkilledOptionsForSlot(slotKey)}
                                    onChange={(optionId) => onSetChoice(slotKey, optionId)}
                                    highlightMissing={showMissing}
                                    required
                                    placeholder="Choose a skill or tool"
                                  />
                                ))}
                              </div>
                            )}

                          {/* Human Versatile -> Grappler: +1 STR / +1 DEX */}
                          {group.id === 'human-origin-feat' &&
                            selectedVersatileFeat === 'grappler' && (
                              <div
                                className="mh-choice-subpanel"
                                aria-label="Grappler ability score"
                              >
                                <p className="mh-choice-subnote">
                                  Prerequisite: Character lv 4+, Strength or Dexterity 13+
                                </p>
                                <ChoiceDropdown
                                  id="choice-human-grappler-asi"
                                  label="Grappler Ability Score Increase"
                                  value={speciesChoices['human-grappler-asi'] ?? ''}
                                  options={[...GRAPPLER_ASI_OPTIONS]}
                                  onChange={(optionId) =>
                                    onSetChoice('human-grappler-asi', optionId)
                                  }
                                  highlightMissing={showMissing}
                                  required
                                  placeholder="Choose DEX or STR"
                                />
                              </div>
                            )}

                          {/* Human Versatile -> Magic Initiate (Cleric / Druid / Wizard) */}
                          {group.id === 'human-origin-feat' && magicInitiateClass && (
                            <div className="mh-choice-subpanel" aria-label="Magic Initiate choices">
                              <p className="mh-choice-subnote">
                                If you&apos;re playing a character who can cast spells, we suggest
                                choosing the same spellcasting modifier. Otherwise, choose your
                                highest stat of the ones listed.
                              </p>
                              <ChoiceDropdown
                                id="choice-human-mi-stat"
                                label="Spellcasting Modifier"
                                value={speciesChoices['human-mi-stat'] ?? ''}
                                options={[...MAGIC_INITIATE_STAT_OPTIONS]}
                                onChange={(optionId) => onSetChoice('human-mi-stat', optionId)}
                                highlightMissing={showMissing}
                                required
                                placeholder="Choose Intelligence, Wisdom, or Charisma"
                              />
                              <ChoiceDropdown
                                id="choice-human-mi-cantrip-1"
                                label="Cantrip 1"
                                value={speciesChoices['human-mi-cantrip-1'] ?? ''}
                                options={miCantripOptions.filter(
                                  (o) => o.id !== speciesChoices['human-mi-cantrip-2'],
                                )}
                                onChange={(optionId) => onSetChoice('human-mi-cantrip-1', optionId)}
                                highlightMissing={showMissing}
                                required
                                placeholder="Choose a cantrip..."
                              />
                              <ChoiceDropdown
                                id="choice-human-mi-cantrip-2"
                                label="Cantrip 2"
                                value={speciesChoices['human-mi-cantrip-2'] ?? ''}
                                options={miCantripOptions.filter(
                                  (o) => o.id !== speciesChoices['human-mi-cantrip-1'],
                                )}
                                onChange={(optionId) => onSetChoice('human-mi-cantrip-2', optionId)}
                                highlightMissing={showMissing}
                                required
                                placeholder="Choose a second cantrip..."
                              />
                              <ChoiceDropdown
                                id="choice-human-mi-spell-1"
                                label="Level 1 Spell"
                                value={speciesChoices['human-mi-spell-1'] ?? ''}
                                options={miLevel1Options}
                                onChange={(optionId) => onSetChoice('human-mi-spell-1', optionId)}
                                highlightMissing={showMissing}
                                required
                                placeholder="Choose a level 1 spell..."
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </SmartScrollBody>

                <div className="mh-panel__footer">
                  <p className="mh-panel__footnote">2024 5e Rules · Common choice presets</p>
                </div>
              </section>

              {/* Column 3: A Little Lore (Portrait + Lore + CTA + Italic Gold Quote) */}
              <section className="mh-panel mh-panel--stretch" aria-label="Species lore">
                <div className="mh-panel__header">
                  <h2 className="mh-panel__heading">A little lore</h2>
                </div>

                <SmartScrollBody>
                  {artUrl && (
                    <div className="mh-lore-portrait">
                      <img src={artUrl} alt="" className="mh-lore-portrait__img" />
                    </div>
                  )}
                  <p className="mh-panel__lore">{activeSpecies.lore}</p>
                </SmartScrollBody>

                <div className="mh-panel__footer">
                  <div
                    className={
                      !canContinue
                        ? 'mh-continue-wrap mh-continue-wrap--blocked'
                        : 'mh-continue-wrap'
                    }
                    onClick={!canContinue ? () => setShowMissing(true) : undefined}
                  >
                    <button
                      type="button"
                      className="mh-btn-primary mh-detail-continue"
                      data-tour="species-continue"
                      disabled={!canContinue}
                      onClick={() => navigate('/builder/class')}
                    >
                      Continue to Class &nbsp;→
                    </button>
                  </div>
                  {showMissing && missingChoices.length > 0 && (
                    <p className="mh-missing-hint" role="status">
                      Missing: {missingChoices.join(', ')}
                    </p>
                  )}
                  <p className="mh-lore-quote">
                    Your ancestry is a beginning, not a limit on who your character can become.
                  </p>
                </div>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
