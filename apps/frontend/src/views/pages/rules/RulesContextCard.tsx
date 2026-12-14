import type {
  CharacterSummaryDto,
  ProficiencyChipDto,
  ProficiencyGroup,
  RulesLens,
} from '@magpies-hoard/domain';
import { Link } from 'react-router-dom';

const SPECIES_ART: Readonly<Record<string, string>> = {
  human: '/assets/species-human.png',
  elf: '/assets/species-elf.png',
  orc: '/assets/species-orc.png',
  dwarf: '/assets/species-dwarf.png',
  tiefling: '/assets/species-tiefling.png',
  dragonborn: '/assets/species-dragonborn.png',
};

const PROFICIENCY_GROUP_ORDER: readonly ProficiencyGroup[] = [
  'Weapons',
  'Armor',
  'Skills',
  'Saving Throws',
  'Languages',
];

export interface RulesContextCardProps {
  lens: Exclude<RulesLens, 'archive'>;
  isAuthenticated: boolean;
  isLoadingCharacter: boolean;
  roster: readonly CharacterSummaryDto[];
  selectedCharacterId: string | null;
  characterName: string | null;
  level: number | null;
  speciesId: string | null;
  subtitle: string | null;
  proficiencyChips: readonly ProficiencyChipDto[];
  activeEntryId: string | null;
  onSelectCharacter: (characterId: string) => void;
  onSelectProficiency: (targetEntryId: string) => void;
  onOpenSignIn: () => void;
}

export function RulesContextCard({
  lens,
  isAuthenticated,
  isLoadingCharacter,
  roster,
  selectedCharacterId,
  characterName,
  level,
  speciesId,
  subtitle,
  proficiencyChips,
  activeEntryId,
  onSelectCharacter,
  onSelectProficiency,
  onOpenSignIn,
}: RulesContextCardProps) {
  if (lens === 'campaign') {
    return (
      <aside className="mh-rules-anchor" aria-label="Campaign rules context">
        <div className="mh-rules-anchor__banner mh-rules-anchor__banner--campaign">
          <div className="mh-rules-anchor__level" aria-label="Campaign status">
            <span className="mh-rules-anchor__level-label">CAMPAIGN</span>
            <span className="mh-rules-anchor__level-value">SRD</span>
          </div>
          <span className="mh-rules-anchor__emblem" aria-hidden="true">
            ⚔
          </span>
        </div>

        <div className="mh-rules-anchor__body">
          <div className="mh-rules-anchor__identity">
            <h2 className="mh-rules-anchor__name">My Campaigns</h2>
            <p className="mh-rules-anchor__meta">Party overview &amp; campaign rules</p>
          </div>

          <div className="mh-rules-anchor__section">
            <p className="mh-rules-anchor__empty-copy">
              When campaigns arrive, your party roster and table house rules will anchor here while
              you browse SRD 5.2 rules side by side.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  if (lens === 'live' && !isAuthenticated) {
    return (
      <aside className="mh-rules-anchor" aria-label="Character rules context">
        <div className="mh-rules-anchor__banner mh-rules-anchor__banner--empty">
          <span className="mh-rules-anchor__emblem" aria-hidden="true">
            d20
          </span>
        </div>

        <div className="mh-rules-anchor__body">
          <div className="mh-rules-anchor__identity">
            <h2 className="mh-rules-anchor__name">Live View</h2>
            <p className="mh-rules-anchor__meta">Sign in to link your saved character</p>
          </div>

          <div className="mh-rules-anchor__section">
            <p className="mh-rules-anchor__empty-copy">
              Sign in to load your character&apos;s proficiencies, weapon properties, and spells
              here—or browse freely in the codex.
            </p>
            <button type="button" className="mh-rules-anchor__cta" onClick={onOpenSignIn}>
              Sign in ↗
            </button>
          </div>
        </div>
      </aside>
    );
  }

  if (lens === 'live' && roster.length === 0 && !isLoadingCharacter) {
    return (
      <aside className="mh-rules-anchor" aria-label="Character rules context">
        <div className="mh-rules-anchor__banner mh-rules-anchor__banner--empty">
          <span className="mh-rules-anchor__emblem" aria-hidden="true">
            d20
          </span>
        </div>

        <div className="mh-rules-anchor__body">
          <div className="mh-rules-anchor__identity">
            <h2 className="mh-rules-anchor__name">No Saved Heroes</h2>
            <p className="mh-rules-anchor__meta">Create a character to tailor your rules</p>
          </div>

          <div className="mh-rules-anchor__section">
            <p className="mh-rules-anchor__empty-copy">
              Once you save a character to your hoard, their proficiencies and tailored rules appear
              here automatically.
            </p>
            <Link to="/builder/species" className="mh-rules-anchor__cta">
              Create a character →
            </Link>
          </div>
        </div>
      </aside>
    );
  }

  if (lens === 'builder' && !characterName) {
    return (
      <aside className="mh-rules-anchor" aria-label="Character creation rules context">
        <div className="mh-rules-anchor__banner mh-rules-anchor__banner--builder">
          <span className="mh-rules-anchor__draft-pill">Draft</span>
          <span className="mh-rules-anchor__emblem" aria-hidden="true">
            ✦
          </span>
        </div>

        <div className="mh-rules-anchor__body">
          <div className="mh-rules-anchor__identity">
            <h2 className="mh-rules-anchor__name">No Active Draft</h2>
            <p className="mh-rules-anchor__meta">Start building to filter rules as you choose</p>
          </div>

          <div className="mh-rules-anchor__section">
            <p className="mh-rules-anchor__empty-copy">
              Pick a species or class in Character Creation and return here anytime to inspect their
              proficiencies and mechanics.
            </p>
            <Link to="/builder/species" className="mh-rules-anchor__cta">
              Open Character Creator →
            </Link>
          </div>
        </div>
      </aside>
    );
  }

  const artworkUrl = speciesId ? SPECIES_ART[speciesId] : undefined;
  const initials = (characterName ?? 'MH').slice(0, 2).toUpperCase();
  const groupedChips = PROFICIENCY_GROUP_ORDER.map((group) => ({
    group,
    chips: proficiencyChips.filter((chip) => chip.group === group),
  })).filter((entry) => entry.chips.length > 0);

  return (
    <aside className="mh-rules-anchor" aria-label="Character rules context">
      <div
        className={`mh-rules-anchor__banner ${
          lens === 'builder' ? 'mh-rules-anchor__banner--builder' : 'mh-rules-anchor__banner--live'
        }`}
      >
        {lens === 'live' && roster.length > 1 && (
          <label className="mh-rules-anchor__switcher">
            <span className="sr-only">Switch character</span>
            <select
              aria-label="Switch character"
              value={selectedCharacterId ?? ''}
              onChange={(e) => onSelectCharacter(e.target.value)}
            >
              {roster.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {lens === 'builder' && <span className="mh-rules-anchor__draft-pill">Draft</span>}

        {level !== null && (
          <div className="mh-rules-anchor__level" aria-label={`Level ${level}`}>
            <span className="mh-rules-anchor__level-label">LEVEL</span>
            <span className="mh-rules-anchor__level-value">{level}</span>
          </div>
        )}

        {artworkUrl ? (
          <img
            src={artworkUrl}
            alt={characterName ?? 'Character portrait'}
            className="mh-rules-anchor__portrait"
          />
        ) : (
          <span className="mh-rules-anchor__monogram" aria-hidden="true">
            {initials}
          </span>
        )}
      </div>

      <div className="mh-rules-anchor__body">
        <div className="mh-rules-anchor__identity">
          <h2 className="mh-rules-anchor__name">
            {isLoadingCharacter ? 'Loading…' : (characterName ?? 'Adventurer')}
          </h2>
          {subtitle && <p className="mh-rules-anchor__meta">{subtitle}</p>}
        </div>

        <div className="mh-rules-anchor__proficiencies" aria-label="Character proficiencies">
          {groupedChips.map(({ group, chips }) => (
            <div key={group} className="mh-rules-prof-group">
              <span className="mh-rules-prof-group__label">{group}</span>
              <div className="mh-rules-prof-group__chips">
                {chips.map((chip) => {
                  const isActive = activeEntryId === chip.targetEntryId;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      data-testid={`prof-chip-${chip.id}`}
                      aria-pressed={isActive}
                      className={
                        isActive
                          ? 'mh-rules-prof-chip mh-rules-prof-chip--active'
                          : 'mh-rules-prof-chip'
                      }
                      onClick={() => onSelectProficiency(chip.targetEntryId)}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
