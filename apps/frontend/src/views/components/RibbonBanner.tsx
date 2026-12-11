export interface RibbonBannerProps {
  label: string;
}

/**
 * Exact Figma V8 swallowtail ribbon banner with crisp stroked > / < notched tails.
 * Fill & stroke colors are controlled via CSS (.mh-ribbon-card) for hover/selected states.
 */
export function RibbonBanner({ label }: RibbonBannerProps) {
  return (
    <div className="mh-ribbon-banner">
      <svg
        className="mh-ribbon-banner__svg"
        viewBox="0 0 324 46"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {/* Left swallowtail */}
        <polygon
          className="mh-ribbon-banner__tail"
          points="1,12 22,12 22,42 1,42 10,27"
          strokeWidth="1.25"
          strokeLinejoin="miter"
        />
        {/* Right swallowtail */}
        <polygon
          className="mh-ribbon-banner__tail"
          points="323,12 302,12 302,42 323,42 314,27"
          strokeWidth="1.25"
          strokeLinejoin="miter"
        />
        {/* Front name bar */}
        <rect
          className="mh-ribbon-banner__bar"
          x="16"
          y="3"
          width="292"
          height="34"
          rx="3"
          strokeWidth="1.25"
        />
      </svg>
      <h2 className="mh-ribbon-card__name">{label}</h2>
    </div>
  );
}
