export interface LevelSelectorProps {
  level: number;
  disabled?: boolean;
  className?: string;
  onChange: (level: number) => void;
}

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

/**
 * V8 UX Rule: Placed ONLY next to the class title on Class Detail and on the Live Character Sheet.
 */
export function LevelSelector({
  level,
  disabled = false,
  className = 'mh-sheet-level-select',
  onChange,
}: LevelSelectorProps) {
  return (
    <select
      aria-label="Character Level"
      className={className}
      value={level}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      {LEVELS.map((lv) => (
        <option key={lv} value={lv}>
          Level {lv}
        </option>
      ))}
    </select>
  );
}
