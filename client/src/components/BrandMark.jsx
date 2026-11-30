function TerminalEmblem() {
  return (
    <svg
      className="brand-logo"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="16" height="16" fill="#101216" />
      <path d="M3 4l4 4-4 4" stroke="#d49b35" strokeWidth="1.7" />
      <line x1="8" y1="12" x2="13" y2="12" stroke="#d4d4d8" strokeWidth="1.7" />
    </svg>
  );
}

export function BrandMark({ size = "md" }) {
  const sizeClass = size === "lg" ? "is-lg" : size === "sm" ? "is-sm" : "";

  return (
    <span className={`brand-mark ${sizeClass}`}>
      <TerminalEmblem />
      <span className="wordmark" aria-label="BITFIGHT">
        BITFIGHT
      </span>
      <span className="pixel-pill">1V1</span>
    </span>
  );
}
