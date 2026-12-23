/** Anatomia's emblem: a plate ring with the body's axis and a vermilion centre point. */
export function BrandMark() {
  return <span className="brand-mark" aria-hidden="true">
    <svg viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="14.5" />
      <circle cx="16" cy="16" r="10" className="brand-mark-inner" />
      <path d="M16 4.5v23M11 10.5h10M12.5 21.5h7" />
      <circle cx="16" cy="16" r="2.2" className="brand-mark-dot" />
    </svg>
  </span>;
}
