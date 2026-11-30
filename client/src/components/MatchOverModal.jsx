import { useEffect } from "react";
import { motion } from "framer-motion";
import { Trophy, Skull, Scale, ArrowLeft } from "lucide-react";
import confetti from "canvas-confetti";

export default function MatchOverModal({ matchEnd, user, onBackToLobby }) {
  const myId = String(user?._id ?? user?.id ?? "");
  const winner =
    matchEnd.winner === null || matchEnd.winner === undefined
      ? null
      : String(matchEnd.winner);

  let outcome = "DRAW";
  let outcomeClass = "is-draw";
  let VerdictIcon = Scale;

  if (winner !== null) {
    if (winner === myId) {
      outcome = "VICTORY";
      outcomeClass = "is-win";
      VerdictIcon = Trophy;
    } else {
      outcome = "DEFEATED";
      outcomeClass = "is-loss";
      VerdictIcon = Skull;
    }
  }

  useEffect(() => {
    if (outcome === "VICTORY") {
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.6 },
        colors: ["#facc15", "#f5f2eb", "#fde047"],
      });
    }
  }, [outcome]);

  const ratingChanges = matchEnd.ratingChanges || {};
  const myRating = myId ? ratingChanges[myId] : null;
  const opponentEntry = Object.entries(ratingChanges).find(([id]) => id !== myId);
  const opponentRating = opponentEntry ? opponentEntry[1] : null;

  function renderChange(change) {
    if (!change) {
      return <span className="figure">--</span>;
    }

    return (
      <span className="figure">
        <span className={change.delta >= 0 ? "up" : "down"}>
          {change.delta >= 0 ? "+" : ""}
          {change.delta}
        </span>
        <span className="arrow">→</span>
        <span>{change.newElo}</span>
      </span>
    );
  }

  return (
    <div className="verdict-screen" role="dialog" aria-modal="true" aria-label="Match Verdict">
      <motion.div
        className="verdict-card"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
      >
        <div className="verdict-card-head">
          <span className="pixel-pill">
            {matchEnd.isBotMatch ? "BOT MATCH · UNRANKED" : "MATCH COMPLETE"}
          </span>
          <div
            style={{
              color: `var(--${
                outcomeClass === "is-win"
                  ? "px"
                  : outcomeClass === "is-loss"
                    ? "crimson"
                    : "text"
              })`,
            }}
          >
            <VerdictIcon size={32} strokeWidth={2.2} />
          </div>
          <div className={`verdict-outcome ${outcomeClass}`}>{outcome}</div>
        </div>

        <div className="verdict-card-body">
          <div className="reason-tags">
            {matchEnd.forfeitedBy ? (
              <span className="reason-tag">
                Forfeited by: {String(matchEnd.forfeitedBy) === myId ? "You" : "Opponent"}
              </span>
            ) : null}
          </div>

          <div className="elo-title">ELO RATING CHANGES</div>

          <div className="elo-grid">
            <div className="elo-card">
              <span className="who">YOU</span>
              {renderChange(myRating)}
            </div>
            <div className="elo-card">
              <span className="who">OPPONENT</span>
              {renderChange(opponentRating)}
            </div>
          </div>

          <button
            type="button"
            className="btn-aurora verdict-back"
            onClick={onBackToLobby}
          >
            <ArrowLeft size={16} strokeWidth={2.4} />
            RETURN TO LOBBY
          </button>
        </div>
      </motion.div>
    </div>
  );
}
