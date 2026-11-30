import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { TIERS, tierFor } from "../utils/api";

export default function RatingChartCard({ elo, rank, wins, losses }) {
  const tier = tierFor(elo);
  const progress = tier.next
    ? Math.max(0, Math.min(100, ((elo - tier.min) / (tier.next - tier.min)) * 100))
    : 100;

  const chartData = [
    { label: "START", elo: 1200 },
    { label: "M1", elo: Math.round((1200 + elo) / 2) - (losses > wins ? 12 : 0) },
    { label: "M2", elo: Math.round(1200 * 0.35 + elo * 0.65) },
    { label: "NOW", elo },
  ];

  return (
    <div className="intel-panel">
      <div className="term-win-bar">
        <div className="term-win-left">
          <span className="term-dots" aria-hidden="true">
            <span className="term-dot is-lit" />
            <span className="term-dot is-steel" />
            <span className="term-dot" />
          </span>
          <span className="term-win-title">YOUR STATS</span>
        </div>
        <span className="pixel-pill">{tier.name}</span>
      </div>

      <div className="intel-panel-body">
        <div className="standing-stats">
          <div className="standing-stat">
            <span className="standing-label">RATING</span>
            <span className="standing-value is-accent">{elo}</span>
          </div>
          <div className="standing-stat">
            <span className="standing-label">RANK</span>
            <span className="standing-value">{rank ? `#${rank}` : "#--"}</span>
          </div>
          <div className="standing-stat">
            <span className="standing-label">RECORD</span>
            <span className="standing-value">
              {wins}W/{losses}L
            </span>
          </div>
        </div>

        <div className="chart-box" aria-label="Rating trajectory">
          <div style={{ width: "100%", height: 96 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="amberFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d49b35" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#d49b35" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#71717a", fontSize: 10, fontFamily: "JetBrains Mono" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={["dataMin - 40", "dataMax + 40"]}
                  tick={{ fill: "#71717a", fontSize: 10, fontFamily: "JetBrains Mono" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "#090a0c",
                    border: "1px solid #d49b35",
                    fontFamily: "JetBrains Mono",
                    fontSize: "11px",
                    color: "#e4e4e7",
                  }}
                />
                <Area
                  type="stepAfter"
                  dataKey="elo"
                  stroke="#d49b35"
                  strokeWidth={2}
                  fill="url(#amberFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="tier-bar-wrap" style={{ marginTop: "0.75rem" }}>
          <div className="tier-bar-label">
            <span>
              {tier.next
                ? `${elo} / ${tier.next} -> ${TIERS[TIERS.indexOf(tier) + 1].name}`
                : `${elo} // TOP`}
            </span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="tier-bar">
            <div className="tier-bar-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
