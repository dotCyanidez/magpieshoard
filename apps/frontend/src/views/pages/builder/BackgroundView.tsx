import type { AlignmentCode, BackgroundDto, StoryDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppearanceFields } from '../../../viewmodels/builderViewModel';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { ChoiceDropdown } from '../../components/ChoiceDropdown';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';
import { SmartScrollBody } from '../../components/SmartScrollBody';
import { OriginLoreModal } from '../../modals/OriginLoreModal';
import { StoryModal } from '../../modals/StoryModal';

const ALIGNMENTS: Array<{ code: AlignmentCode; label: string }> = [
  { code: 'LG', label: 'Lawful Good' },
  { code: 'NG', label: 'Neutral Good' },
  { code: 'CG', label: 'Chaotic Good' },
  { code: 'LN', label: 'Lawful Neutral' },
  { code: 'TN', label: 'True Neutral' },
  { code: 'CN', label: 'Chaotic Neutral' },
  { code: 'LE', label: 'Lawful Evil' },
  { code: 'NE', label: 'Neutral Evil' },
  { code: 'CE', label: 'Chaotic Evil' },
];

export interface BackgroundViewProps {
  backgroundList: BackgroundDto[];
  selectedBackground: BackgroundDto | null;
  backgroundChoices: Record<string, string>;
  characterName: string;
  editingCharacterId?: string | null;
  story: StoryDto;
  canContinue: boolean;
  isLoading: boolean;
  onLoadBackgrounds: () => void;
  onSelectBackground: (backgroundId: string) => void;
  onSetChoice: (groupId: string, optionId: string) => void;
  onSetCharacterName: (name: string) => void;
  onSetUseAlignment: (useAlignment: boolean) => void;
  onSetAlignment: (alignment: AlignmentCode | null) => void;
  onUpdateAppearance: (fields: Partial<AppearanceFields>) => void;
  onSetBackstory: (backstory: string) => void;
}

export function BackgroundView({
  backgroundList,
  selectedBackground,
  backgroundChoices,
  characterName,
  editingCharacterId = null,
  story,
  canContinue,
  isLoading,
  onLoadBackgrounds,
  onSelectBackground,
  onSetChoice,
  onSetCharacterName,
  onSetUseAlignment,
  onSetAlignment,
  onUpdateAppearance,
  onSetBackstory,
}: BackgroundViewProps) {
  const navigate = useNavigate();
  const [loreOpen, setLoreOpen] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [showMissing, setShowMissing] = useState(false);

  useEffect(() => {
    if (backgroundList.length === 0) onLoadBackgrounds();
  }, [backgroundList.length, onLoadBackgrounds]);

  useEffect(() => {
    if (canContinue && showMissing) setShowMissing(false);
  }, [canContinue, showMissing]);

  const isNameMissing = characterName.trim().length === 0;
  const missingItems: string[] = [];
  if (!selectedBackground) {
    missingItems.push('Select Origin');
  } else {
    for (const group of selectedBackground.choices) {
      if (!backgroundChoices[group.id]) missingItems.push(group.label);
    }
  }
  if (isNameMissing) missingItems.push('Character Name');

  const handleBlockedContinue = () => {
    setShowMissing(true);
    if (isNameMissing) {
      const nameInput = document.getElementById('mh-adventurer-name');
      nameInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameInput?.focus();
    }
  };

  const originOptions = backgroundList.map((bg) => ({
    id: bg.id,
    label: bg.name,
    tooltip: `${bg.originFeatName} · ${bg.originLore}`,
  }));

  return (
    <div className="mh-builder">
      <BuilderStepBar
        activeStep="background"
        hideNameInput
        editingCharacterId={editingCharacterId}
      />

      <main className="mh-builder__container">
        <header className="mh-builder__header">
          <p className="mh-chapter-eyebrow">CHAPTER III &nbsp;—&nbsp; ORIGIN &amp; BIOGRAPHY</p>
          <div className="mh-bg-title-row">
            <h1 className="mh-builder__title">
              {selectedBackground ? selectedBackground.name : 'Choose a Background'}
            </h1>
            <div
              className={
                showMissing && isNameMissing
                  ? 'mh-bg-name-field mh-missing-highlight'
                  : 'mh-bg-name-field'
              }
              data-tour="adventurer-name"
            >
              <label htmlFor="mh-adventurer-name" className="mh-bg-name-field__label">
                ADVENTURER
              </label>
              <input
                id="mh-adventurer-name"
                type="text"
                aria-label="Character Name"
                className="mh-bg-name-field__input"
                maxLength={80}
                value={characterName}
                placeholder="Enter character name..."
                onChange={(e) => onSetCharacterName(e.target.value)}
              />
            </div>
          </div>
        </header>

        {isLoading && backgroundList.length === 0 && (
          <p className="mh-builder__status">Loading SRD 5.2 backgrounds...</p>
        )}

        <div className="mh-detail-3col mh-detail-3col--equal mh-detail-3col--locked mh-detail-3col--background">
          {/* Box 1: Seamless Collapsible Background Features */}
          <section className="mh-panel mh-panel--stretch" aria-label="Background features">
            <div className="mh-panel__header">
              <h2 className="mh-panel__heading">Background features</h2>
              <p className="mh-panel__sub">Open a feature when you want the details.</p>
            </div>

            <SmartScrollBody>
              {!selectedBackground ? (
                <p className="mh-panel__muted">
                  Choose an origin under &ldquo;Select Origin&rdquo; to inspect its traits.
                </p>
              ) : (
                <div className="mh-feature-list">
                  {selectedBackground.features.map((feature) => (
                    <SeamlessCollapsible
                      key={feature.id}
                      title={feature.name}
                      summary={feature.summary}
                    >
                      <p className="mh-feature-list__desc">{feature.description}</p>
                    </SeamlessCollapsible>
                  ))}
                  <SeamlessCollapsible
                    title="Skill Proficiencies"
                    summary={selectedBackground.skillProficiencies.join(' & ')}
                  >
                    <p className="mh-feature-list__desc">
                      You gain proficiency in {selectedBackground.skillProficiencies.join(' and ')}.
                    </p>
                  </SeamlessCollapsible>
                </div>
              )}
            </SmartScrollBody>

            {selectedBackground && (
              <div className="mh-panel__footer">
                <button type="button" className="mh-link-btn" onClick={() => setLoreOpen(true)}>
                  Origin Lore &nbsp;↗
                </button>
              </div>
            )}
          </section>

          {/* Box 2: Select Origin + Background Choice Dropdowns */}
          <section
            className="mh-panel mh-panel--stretch"
            aria-label="Background choices"
            data-tour="background-origin"
          >
            <div className="mh-panel__header">
              <h2 className="mh-panel__heading">Your choices</h2>
              <p className="mh-panel__sub">Just the decisions your character needs.</p>
            </div>

            <SmartScrollBody>
              <div className="mh-choice-list">
                <ChoiceDropdown
                  id="bg-select-origin"
                  label="Select Origin"
                  placeholder="Select Origin..."
                  value={selectedBackground?.id ?? ''}
                  options={originOptions}
                  onChange={onSelectBackground}
                  highlightMissing={showMissing}
                />

                {selectedBackground?.choices.map((group) => (
                  <ChoiceDropdown
                    key={group.id}
                    id={`bg-choice-${group.id}`}
                    label={group.label}
                    value={backgroundChoices[group.id] ?? ''}
                    options={group.options}
                    onChange={(optionId) => onSetChoice(group.id, optionId)}
                    highlightMissing={showMissing}
                  />
                ))}
              </div>
            </SmartScrollBody>

            <div className="mh-panel__footer">
              <p className="mh-panel__footnote">2024 5e Rules · Common choice presets</p>
            </div>
          </section>

          {/* Box 3: Your Story (V8 Alignment Toggle, 6 horizontal appearance rows, Story Modal + CTA) */}
          <section
            className="mh-panel mh-panel--stretch"
            aria-label="Your story"
            data-tour="background-story"
          >
            <div className="mh-panel__header">
              <h2 className="mh-panel__heading">Your story</h2>
            </div>

            <SmartScrollBody>
              <div className="mh-alignment-block">
                <p className="mh-alignment-block__label">Do you use alignment?</p>
                <div className="mh-toggle-pair">
                  <button
                    type="button"
                    aria-pressed={story.useAlignment}
                    className={
                      story.useAlignment ? 'mh-v8-toggle mh-v8-toggle--active' : 'mh-v8-toggle'
                    }
                    onClick={() => onSetUseAlignment(true)}
                  >
                    {story.useAlignment && <span aria-hidden="true">✓ </span>}
                    Yes
                  </button>
                  <button
                    type="button"
                    aria-pressed={!story.useAlignment}
                    className={
                      !story.useAlignment ? 'mh-v8-toggle mh-v8-toggle--active' : 'mh-v8-toggle'
                    }
                    onClick={() => onSetUseAlignment(false)}
                  >
                    {!story.useAlignment && <span aria-hidden="true">✓ </span>}
                    No
                  </button>
                </div>

                {story.useAlignment && (
                  <select
                    aria-label="Alignment"
                    className="mh-field__input mh-select-v8"
                    style={{ marginTop: '10px', width: '100%' }}
                    value={story.alignment ?? ''}
                    onChange={(e) =>
                      onSetAlignment((e.target.value || null) as AlignmentCode | null)
                    }
                  >
                    <option value="">Select Alignment...</option>
                    {ALIGNMENTS.map((a) => (
                      <option key={a.code} value={a.code}>
                        {a.label} ({a.code})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="mh-appearance-rows">
                {(
                  [
                    ['hair', 'Hair', 'Dark brown'],
                    ['skin', 'Skin', 'Warm tan'],
                    ['eyes', 'Eyes', 'Hazel'],
                    ['height', 'Height', '6\'0"'],
                    ['age', 'Age', '24'],
                    ['gender', 'Gender', 'Male'],
                  ] as const
                ).map(([key, label, placeholder]) => (
                  <label key={key} className="mh-appearance-row">
                    <span className="mh-appearance-row__label">{label}</span>
                    <input
                      type="text"
                      className="mh-appearance-row__input"
                      maxLength={60}
                      placeholder={placeholder}
                      value={story[key]}
                      onChange={(e) => onUpdateAppearance({ [key]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
            </SmartScrollBody>

            <div className="mh-panel__footer mh-story-actions">
              <button
                type="button"
                className="mh-btn-gold-outline"
                onClick={() => setStoryOpen(true)}
              >
                Tell us your story &nbsp;↗
              </button>
              <div
                className={
                  !canContinue ? 'mh-continue-wrap mh-continue-wrap--blocked' : 'mh-continue-wrap'
                }
                onClick={!canContinue ? handleBlockedContinue : undefined}
              >
                <button
                  type="button"
                  className="mh-btn-primary mh-detail-continue"
                  disabled={!canContinue}
                  onClick={() => navigate('/builder/abilities')}
                >
                  Continue to Abilities &nbsp;→
                </button>
              </div>
              {showMissing && missingItems.length > 0 && (
                <p className="mh-missing-hint" role="status">
                  Missing: {missingItems.join(', ')}
                </p>
              )}
            </div>
          </section>
        </div>
      </main>

      {selectedBackground && (
        <OriginLoreModal
          isOpen={loreOpen}
          backgroundName={selectedBackground.name}
          originFeatName={selectedBackground.originFeatName}
          originLore={selectedBackground.originLore}
          onClose={() => setLoreOpen(false)}
        />
      )}

      <StoryModal
        isOpen={storyOpen}
        backstory={story.backstory}
        onSave={onSetBackstory}
        onClose={() => setStoryOpen(false)}
      />
    </div>
  );
}
