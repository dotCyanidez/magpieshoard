import type { BackgroundDto, SpeciesDto, StoryDto } from '@magpies-hoard/domain';

export interface BackgroundBioTabProps {
  story: StoryDto;
  species: SpeciesDto | null;
  background: BackgroundDto | null;
}

export function BackgroundBioTab({ story, species, background }: BackgroundBioTabProps) {
  const bioFields: Array<{ label: string; value: string }> = [
    { label: 'Age', value: story.age || '—' },
    { label: 'Hair', value: story.hair || '—' },
    { label: 'Eyes', value: story.eyes || '—' },
    { label: 'Height', value: story.height || '—' },
    { label: 'Skin', value: story.skin || '—' },
    { label: 'Gender', value: story.gender || '—' },
  ];

  return (
    <div className="mh-tab-panel mh-tab-panel--v8" role="tabpanel" aria-labelledby="rail-tab-6">
      <div>
        <p className="mh-v8-eyebrow">CHARACTER IDENTITY</p>
        <h2 className="mh-v8-page-title">Character Bio</h2>
      </div>

      <section className="mh-v8-section" aria-label="Character Bio">
        <div className="mh-bio-grid mh-bio-grid--v8">
          {bioFields.map((field) => (
            <div key={field.label} className="mh-bio-v8-cell">
              <span className="mh-bio-v8-cell__label">{field.label}</span>
              <div className="mh-bio-v8-cell__box">{field.value}</div>
            </div>
          ))}
        </div>

        <div className="mh-bio-alignment-row">
          <div className="mh-bio-v8-cell">
            <span className="mh-bio-v8-cell__label">Alignment</span>
            <div className="mh-bio-v8-cell__box">
              {story.useAlignment && story.alignment ? story.alignment : 'Not used'}
            </div>
          </div>
          <p className="mh-bio-alignment-note">Optional — controlled by Builder alignment toggle</p>
        </div>
      </section>

      <div className="mh-v8-divider" />

      <section className="mh-v8-section" aria-label="Your Story">
        <h2 className="mh-v8-heading">Your story</h2>
        <div className="mh-story-box-v8">
          <p className="mh-story-text">
            {story.backstory ||
              'No backstory recorded yet. Edit your character to tell their tale.'}
          </p>
          {background?.originLore && (
            <p
              className="mh-story-text"
              style={{ marginTop: '14px', color: 'var(--mh-text-muted)' }}
            >
              <strong style={{ color: 'var(--mh-gold)' }}>Origin ({background.name}):</strong>{' '}
              {background.originLore}
            </p>
          )}
          {species?.lore && (
            <p
              className="mh-story-text"
              style={{ marginTop: '10px', color: 'var(--mh-text-muted)' }}
            >
              <strong style={{ color: 'var(--mh-gold)' }}>{species.name}:</strong> {species.lore}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
