import { Clock, Zap, Flame, ShieldAlert } from "lucide-react";

export const MODES = [
  { id: "easy", name: "Blitz", meta: "Easy", duration: "10 min", Icon: Zap },
  { id: "medium", name: "Standard", meta: "Medium", duration: "20 min", Icon: Flame },
  { id: "hard", name: "Hardcore", meta: "Hard", duration: "30 min", Icon: ShieldAlert },
];

export default function ModeGrid({ selectedMode, onSelectMode, disabled }) {
  return (
    <div className="modes-grid" role="radiogroup" aria-label="Match Modes">
      {MODES.map((mode) => {
        const selected = selectedMode === mode.id;
        const ModeIcon = mode.Icon;

        return (
          <button
            key={mode.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`mode-card ${selected ? "is-selected" : ""}`}
            onClick={() => onSelectMode(mode.id)}
            disabled={disabled}
          >
            <div className="mode-card-top">
              <span className="mode-name-wrap">
                <ModeIcon size={16} strokeWidth={2.4} />
                <span className="mode-name">{mode.name}</span>
              </span>
              <span className="mode-pip" aria-hidden="true" />
            </div>

            <div className="mode-card-foot">
              <span className="mode-tag">{mode.meta}</span>
              <span className="mode-duration">
                <Clock size={12} strokeWidth={2.2} /> {mode.duration}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
