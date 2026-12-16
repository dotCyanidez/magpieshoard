export interface FooterProps {
  onOpenCookieSettings?: () => void;
}

export function Footer({ onOpenCookieSettings }: FooterProps) {
  return (
    <footer className="mh-footer">
      <p>
        This work includes material from the System Reference Document 5.2 (&ldquo;SRD 5.2&rdquo;)
        by Wizards of the Coast LLC, available at{' '}
        <a
          href="https://www.dndbeyond.com/srd"
          target="_blank"
          rel="noreferrer"
          style={{ color: 'var(--mh-gold)' }}
        >
          https://www.dndbeyond.com/srd
        </a>
        . The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License.
      </p>
      {onOpenCookieSettings && (
        <button type="button" className="mh-footer__link" onClick={onOpenCookieSettings}>
          Cookie settings
        </button>
      )}
    </footer>
  );
}
