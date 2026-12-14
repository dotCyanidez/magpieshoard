import type { BackgroundDto, SpeciesDto, StoryDto } from '@magpies-hoard/domain';

export interface BackgroundBioTabProps {
  story: StoryDto;
  species: SpeciesDto | null;
  background: BackgroundDto | null;
}

export function BackgroundBioTab({ story, species, background }: BackgroundBioTabProps) {
  const bioFields: Array<{ label: string; value: string }> = [
    { label: 'Hair', value: story.hair || '—' },
    { label: 'Skin', value: story.skin || '—' },
    { label: 'Eyes', value: story.eyes || '—' },
    { label: 'Height', value: story.height || '—' },
    { label: 'Age', value: story.age || '—' },
    { label: 'Gender', value: story.gender || '—' },
  ];

  return (
    <div className="mh-tab-panel" role="tabpanel" aria-labelledby="rail-tab-6">
      <section className="mh-sheet-block" aria-label="Character Bio">
        <div className="mh-sheet-block__header">
          <h2 className="mh-sheet-block__title">Character Bio</h2>
          {story.useAlignment && story.alignment && (
            <span className="mh-badge-gold">Alignment: {story.alignment}</span>
          )}
        </div>

        <div className="mh-bio-grid">
          {bioFields.map((field) => (
            <div key={field.label} className="mh-bio-field">
              <span className="mh-bio-field__label">{field.label}</span>
              <span className="mh-bio-field__value">{field.value}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mh-sheet-block" aria-label="Your Story">
        <h2 className="mh-sheet-block__title">Your Story</h2>
        <p className="mh-story-text">
          {story.backstory || 'No backstory recorded yet. Edit your character to tell their tale.'}
        </p>
      </section>

      {(background || species) && (
        <section className="mh-sheet-block" aria-label="Origin and Lineage">
          <h2 className="mh-sheet-block__title">Origin — {background?.name ?? 'Adventurer'}</h2>
          {background?.originLore && <p className="mh-story-text">{background.originLore}</p>}
          {species?.lore && (
            <p className="mh-story-text" style={{ marginTop: '10px' }}>
              <strong>{species.name}:</strong> {species.lore}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
