import type { AlignmentCode, BackgroundDto, StoryDto } from '@magpies-hoard/domain';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppearanceFields } from '../../../viewmodels/builderViewModel';
import { BuilderStepBar } from '../../components/BuilderStepBar';
import { GoldHoverTip } from '../../components/GoldHoverTip';
import { SeamlessCollapsible } from '../../components/SeamlessCollapsible';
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

  useEffect(() => {
    if (backgroundList.length === 0) onLoadBackgrounds();
  }, [backgroundList.length, onLoadBackgrounds]);

  return (
    <div className="mh-builder">
      <BuilderStepBar activeStep="background" characterName={characterName} />

      <main className="mh-builder__container">
        <header className="mh-builder__header">
          <p className="mh-chapter-eyebrow">CHAPTER III &nbsp;—&nbsp; ORIGIN</p>
          <h1 className="mh-builder__title">Choose a Background</h1>
          <div className="mh-bg-picker" role="group" aria-label="Select Background">
            {backgroundList.map((bg) => {
              const active = selectedBackground?.id === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  className={active ? 'mh-spell-chip mh-spell-chip--active' : 'mh-spell-chip'}
                  aria-pressed={active}
                  onClick={() => onSelectBackground(bg.id)}
                >
                  {bg.name}
                </button>
              );
            })}
          </div>
        </header>

        {isLoading && backgroundList.length === 0 && (
          <p className="mh-builder__status">Loading SRD 5.2 backgrounds...</p>
        )}

        <div className="mh-detail-3col mh-detail-3col--equal">
          {/* Box 1: Seamless Collapsible Background Features */}
          <section className="mh-panel" aria-label="Background features">
            <h2 className="mh-panel__heading">
              {selectedBackground ? `${selectedBackground.name} features` : 'Background features'}
            </h2>
            <p className="mh-panel__sub">Open a feature when you want the details.</p>
            {!selectedBackground ? (
              <p className="mh-panel__muted">Pick a background above to inspect its traits.</p>
            ) : (
              <>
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
                </div>
                <button
                  type="button"
                  className="mh-btn-secondary"
                  style={{ marginTop: '16px', width: '100%', justifyContent: 'center' }}
                  onClick={() => setLoreOpen(true)}
                >
                  Origin Lore ↗
                </button>
              </>
            )}
          </section>

          {/* Box 2: Interactive Background Choice Dropdowns */}
          <section className="mh-panel mh-panel--stretch" aria-label="Background choices">
            <div>
              <h2 className="mh-panel__heading">Your choices</h2>
              <p className="mh-panel__sub">Just the decisions your origin needs.</p>
              {!selectedBackground ? (
                <p className="mh-panel__muted">
                  Select a background to configure bonuses and gear.
                </p>
              ) : selectedBackground.choices.length === 0 ? (
                <p className="mh-panel__muted">No extra choices required for this background.</p>
              ) : (
                <div className="mh-choice-list">
                  {selectedBackground.choices.map((group) => {
                    const currentVal = backgroundChoices[group.id] ?? '';
                    const selectedOpt = group.options.find((o) => o.id === currentVal);
                    const tipText =
                      selectedOpt?.tooltip ??
                      group.options.map((o) => `${o.label}: ${o.tooltip}`).join(' · ');

                    return (
                      <div key={group.id} className="mh-choice-group">
                        <div className="mh-choice-group__head">
                          <label
                            htmlFor={`bg-choice-${group.id}`}
                            className="mh-field__label mh-field__label--gold"
                          >
                            {group.label}
                          </label>
                          <GoldHoverTip tip={tipText}>
                            <span
                              className="mh-info-badge"
                              tabIndex={0}
                              aria-label={`Tip for ${group.label}`}
                            >
                              ⓘ
                            </span>
                          </GoldHoverTip>
                        </div>
                        <select
                          id={`bg-choice-${group.id}`}
                          className="mh-field__input mh-select-v8"
                          value={currentVal}
                          onChange={(e) => onSetChoice(group.id, e.target.value)}
                        >
                          <option value="">Select {group.label}...</option>
                          {group.options.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {selectedOpt && (
                          <p className="mh-choice-group__tip">{selectedOpt.tooltip}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="mh-panel__footnote">2024 5e Rules · Common choice presets</p>
          </section>

          {/* Box 3: Your Story (Name, Alignment Toggle default No, 6 Appearance fields, Story Modal) */}
          <section className="mh-panel mh-panel--stretch" aria-label="Your story">
            <div className="mh-choice-list">
              <div>
                <h2 className="mh-panel__heading">Your story</h2>
                <p className="mh-panel__sub">Name, look, and personal history.</p>
              </div>

              <label className="mh-field">
                <span className="mh-field__label">Character Name</span>
                <input
                  type="text"
                  className="mh-field__input"
                  maxLength={80}
                  value={characterName}
                  onChange={(e) => onSetCharacterName(e.target.value)}
                  placeholder="e.g. Rowan Halstead"
                />
              </label>

              <div className="mh-alignment-row">
                <span className="mh-field__label">Do you use alignment?</span>
                <div className="mh-toggle-pair">
                  <button
                    type="button"
                    aria-pressed={story.useAlignment}
                    className={
                      story.useAlignment ? 'mh-spell-chip mh-spell-chip--active' : 'mh-spell-chip'
                    }
                    onClick={() => onSetUseAlignment(true)}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    aria-pressed={!story.useAlignment}
                    className={
                      !story.useAlignment ? 'mh-spell-chip mh-spell-chip--active' : 'mh-spell-chip'
                    }
                    onClick={() => onSetUseAlignment(false)}
                  >
                    No
                  </button>
                </div>
              </div>

              {story.useAlignment && (
                <label className="mh-field">
                  <span className="mh-field__label">Alignment</span>
                  <select
                    aria-label="Alignment"
                    className="mh-field__input"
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
                </label>
              )}

              <div className="mh-appearance-grid">
                {(
                  [
                    ['hair', 'Hair'],
                    ['skin', 'Skin'],
                    ['eyes', 'Eyes'],
                    ['height', 'Height'],
                    ['age', 'Age'],
                    ['gender', 'Gender'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="mh-field">
                    <span className="mh-field__label">{label}</span>
                    <input
                      type="text"
                      className="mh-field__input"
                      maxLength={60}
                      value={story[key]}
                      onChange={(e) => onUpdateAppearance({ [key]: e.target.value })}
                    />
                  </label>
                ))}
              </div>

              <button
                type="button"
                className="mh-btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => setStoryOpen(true)}
              >
                Tell us your story ↗
              </button>
            </div>

            <button
              type="button"
              className="mh-btn-primary mh-detail-continue"
              disabled={!canContinue}
              onClick={() => navigate('/builder/abilities')}
            >
              Continue to Abilities →
            </button>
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
