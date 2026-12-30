import type { ProficiencyLevel } from '@magpies-hoard/domain';

export interface ProficiencyIconProps {
  level: ProficiencyLevel;
  size?: number;
  className?: string;
}

export const PROFICIENCY_LABELS: Readonly<Record<ProficiencyLevel, string>> = {
  none: 'Not proficient',
  half: 'Half proficient',
  proficient: 'Proficient',
  expertise: 'Expertise',
};

const SUN_RAYS = Array.from({ length: 24 }, (_, idx) => {
  const angleDeg = idx * 15;
  const rad = (angleDeg * Math.PI) / 180;
  const isLong = idx % 3 === 0;
  const rInner = 6.35;
  const rOuter = isLong ? 10.75 : 8.55;
  return {
    key: angleDeg,
    x1: Number((12 + Math.sin(rad) * rInner).toFixed(3)),
    y1: Number((12 - Math.cos(rad) * rInner).toFixed(3)),
    x2: Number((12 + Math.sin(rad) * rOuter).toFixed(3)),
    y2: Number((12 - Math.cos(rad) * rOuter).toFixed(3)),
  };
});

/**
 * Renders the 4 D&D proficiency tier icons in Hoard Dark Gold (`--mh-gold` / `#d6ab61`):
 * - `none`: Muted open ring
 * - `half`: Golden crescent moon (matching reference image 1)
 * - `proficient`: Solid golden circle
 * - `expertise`: Golden sunburst with alternating long & short rays (matching reference image 2)
 */
export function ProficiencyIcon({ level, size = 16, className }: ProficiencyIconProps) {
  const classes = ['mh-prof-icon', `mh-prof-icon--${level}`, className].filter(Boolean).join(' ');

  if (level === 'half') {
    return (
      <svg
        className={classes}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        data-proficiency-icon="half"
      >
        <path
          d="M14.6 2.55a9.75 9.75 0 1 0 6.85 13.65A8.15 8.15 0 0 1 14.6 2.55Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  if (level === 'expertise') {
    return (
      <svg
        className={classes}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        data-proficiency-icon="expertise"
      >
        <circle cx="12" cy="12" r="4.55" fill="currentColor" />
        {SUN_RAYS.map((ray) => (
          <line
            key={ray.key}
            x1={ray.x1}
            y1={ray.y1}
            x2={ray.x2}
            y2={ray.y2}
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        ))}
      </svg>
    );
  }

  if (level === 'proficient') {
    return (
      <svg
        className={classes}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        data-proficiency-icon="proficient"
      >
        <circle cx="12" cy="12" r="6.25" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      className={classes}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      data-proficiency-icon="none"
    >
      <circle cx="12" cy="12" r="5.75" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}
