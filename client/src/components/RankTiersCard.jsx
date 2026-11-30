import { TIERS, tierFor } from "../utils/api";

export default function RankTiersCard({ elo }) {
  const currentTier = tierFor(elo);

  return (
    <div className="intel-panel">
      <div className="term-win-bar">
        <div className="term-win-left">
          <span className="term-dots" aria-hidden="true">
            <span className="term-dot is-lit" />
            <span className="term-dot" />
            <span className="term-dot" />
          </span>
          <span className="term-win-title">RANK TIERS</span>
        </div>
      </div>

      <div className="intel-panel-body">
        <ul className="protocol-list">
          {TIERS.map((tier) => {
            const active = tier.name === currentTier.name;
            return (
              <li key={tier.name} className={active ? "is-current-tier" : undefined}>
                <span>{tier.name}</span>
                <b>{tier.next ? `${tier.min} - ${tier.next - 1}` : `${tier.min}+`}</b>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
