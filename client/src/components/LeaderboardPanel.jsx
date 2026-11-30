import { Crown } from "lucide-react";
import { fighterId, eloOf, tierFor } from "../utils/api";

export default function LeaderboardPanel({
  leaderboard,
  myId,
  boardFilter,
  onFilterChange,
}) {
  const filteredBoard = leaderboard.filter((player, idx) => {
    if (boardFilter === "rated") return eloOf(player) !== null;
    if (boardFilter === "top5") return idx < 5;
    return true;
  });

  return (
    <section className="board-card">
      <div className="term-win-bar">
        <div className="term-win-left">
          <span className="term-dots" aria-hidden="true">
            <span className="term-dot is-lit" />
            <span className="term-dot" />
            <span className="term-dot" />
          </span>
          <span className="term-win-title">GLOBAL LEADERBOARD</span>
          <span className="board-meta">· {leaderboard.length}</span>
        </div>

        <div className="board-filters" role="tablist" aria-label="Leaderboard Filter">
          {[
            { id: "all", label: "All" },
            { id: "rated", label: "Rated" },
            { id: "top5", label: "Top 5" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={boardFilter === tab.id}
              className={`filter-pill ${boardFilter === tab.id ? "is-active" : ""}`}
              onClick={() => onFilterChange(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredBoard.length === 0 ? (
        <p className="board-empty">No players match this filter.</p>
      ) : (
        <div className="board-scroll-compact">
          <table className="board-table">
            <thead>
              <tr>
                <th style={{ width: "4.75rem" }}>RANK</th>
                <th>PLAYER</th>
                <th>W / L</th>
                <th>TIER</th>
                <th style={{ textAlign: "right" }}>RATING</th>
              </tr>
            </thead>
            <tbody>
              {filteredBoard.map((player, index) => {
                const actualRank = leaderboard.indexOf(player);
                const isMe = fighterId(player) === myId;
                const isTop3 = actualRank < 3;
                const rowElo = eloOf(player);
                const pWins = player.wins ?? player.stats?.wins ?? 0;
                const pLosses = player.losses ?? player.stats?.losses ?? 0;
                const handle = player.username || player.email || "Player";

                return (
                  <tr
                    key={player._id || index}
                    className={[isTop3 ? "is-top3" : "", isMe ? "is-me" : ""]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <td className="rank-num">
                      <span className="rank-wrap">
                        {actualRank === 0 ? <Crown size={12} strokeWidth={2.4} /> : null}
                        #{String(actualRank + 1).padStart(2, "0")}
                      </span>
                    </td>
                    <td>
                      <span className="player-cell">
                        <span className="player-mini-avatar" aria-hidden="true">
                          {handle.charAt(0).toUpperCase()}
                        </span>
                        <span>{handle}</span>
                        {isMe ? <span className="you-pill">YOU</span> : null}
                      </span>
                    </td>
                    <td className="wl-cell">
                      {pWins}W/{pLosses}L
                    </td>
                    <td className="tier-cell">
                      {rowElo === null ? "--" : tierFor(rowElo).name}
                    </td>
                    <td className="rating-num">{rowElo ?? "--"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
