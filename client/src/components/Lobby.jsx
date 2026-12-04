import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, LogOut, LogIn, Swords, Radar, X, Braces, Terminal } from "lucide-react";
import { BrandMark } from "./BrandMark";
import ModeGrid, { MODES } from "./ModeGrid";
import ProblemOfTheDay from "./ProblemOfTheDay";
import LeaderboardPanel from "./LeaderboardPanel";
import RatingChartCard from "./RatingChartCard";
import RankTiersCard from "./RankTiersCard";
import { fighterId } from "../utils/api";

const QUEUE_TIMEOUT_SECONDS = 120;

const PROBLEM_TYPES = [
  { id: "dsa", label: "DSA", Icon: Braces },
  { id: "codeforces", label: "Codeforces", Icon: Terminal },
];

function formatElapsed(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function Lobby({
  user,
  leaderboard,
  potd,
  potdSolved,
  socketReady,
  inQueue,
  queueMessage,
  onFindMatch,
  onLeaveQueue,
  onSolvePotd,
  onOpenProfile,
  onOpenAuth,
  onLogout,
}) {
  const [problemType, setProblemType] = useState("dsa");
  const [selectedMode, setSelectedMode] = useState("medium");
  const [boardFilter, setBoardFilter] = useState("all");
  const [queueElapsed, setQueueElapsed] = useState(0);

  useEffect(() => {
    if (!inQueue) {
      setQueueElapsed(0);
      return;
    }

    const interval = setInterval(() => {
      setQueueElapsed((prev) => {
        if (prev + 1 >= QUEUE_TIMEOUT_SECONDS) {
          return QUEUE_TIMEOUT_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [inQueue]);

  useEffect(() => {
    if (inQueue && queueElapsed >= QUEUE_TIMEOUT_SECONDS + 5) {
      onLeaveQueue(selectedMode, problemType);
    }
  }, [inQueue, queueElapsed, onLeaveQueue, selectedMode, problemType]);

  function handlePotdSolve() {
    setPotdNotice(true);
    setTimeout(() => setPotdNotice(false), 2600);
  }

  const myId = fighterId(user);
  const activeTypeObj = PROBLEM_TYPES.find((t) => t.id === problemType) || PROBLEM_TYPES[0];
  const activeModeObj = MODES.find((m) => m.id === selectedMode) || MODES[1];

  let myRank = null;
  for (let i = 0; i < leaderboard.length; i += 1) {
    if (fighterId(leaderboard[i]) === myId) {
      myRank = i + 1;
      break;
    }
  }

  const myElo = user.rating ?? user.stats?.elo ?? 1200;
  const myWins = user.wins ?? user.stats?.wins ?? 0;
  const myLosses = user.losses ?? user.stats?.losses ?? 0;

  return (
    <div className="lobby-page art-canvas">
      <header className="top-nav">
        <BrandMark />

        <div className="top-nav-right">
          <button type="button" className="btn-secondary" onClick={onOpenProfile} title="Edit handle & profile">
            <User size={14} strokeWidth={2} />
            {user?.username || "profile"}
          </button>
          {user?.isGuest || !user ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={onOpenAuth}
            >
              <LogIn size={14} strokeWidth={2} />
              sign in
            </button>
          ) : (
            <button
              type="button"
              className="btn-icon"
              onClick={onLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={15} strokeWidth={2} />
            </button>
          )}
        </div>
      </header>

      {/* ---- ABOVE THE FOLD ---- */}
      <section className="lobby-above-fold">
        <div className="lobby-stage-wide">
          <div className="hero-block">
            <h1 className="hero-title">
              Real-time <span className="hero-title-pixel">1v1</span> coding battles
              <span className="term-cursor" aria-hidden="true">_</span>
            </h1>
            <p className="hero-subtitle">
              Choose a mode, match an opponent, ship passing code first.
            </p>
          </div>

          <div className="problem-type-toggle" role="radiogroup" aria-label="Problem Type">
            {PROBLEM_TYPES.map((type) => {
              const active = problemType === type.id;
              const TypeIcon = type.Icon;
              return (
                <button
                  key={type.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`problem-type-btn ${active ? "is-selected" : ""}`}
                  onClick={() => setProblemType(type.id)}
                  disabled={inQueue}
                >
                  <span className="problem-type-main">
                    <TypeIcon size={15} strokeWidth={2.3} />
                    <span>{type.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <ModeGrid
            selectedMode={selectedMode}
            onSelectMode={setSelectedMode}
            disabled={inQueue}
          />

          <div className="cta-zone-wide" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {inQueue ? (
                <motion.div
                  key="queued"
                  className="queue-card"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <div className="queue-info">
                    <div className="queue-status">
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        style={{ display: "inline-flex" }}
                      >
                        <Radar size={16} strokeWidth={2.2} />
                      </motion.span>
                      <span>{queueMessage || "Searching for opponent..."}</span>
                    </div>
                    <div className="queue-sub">
                      <span className="queue-mode-tag">
                        {activeTypeObj.label.toUpperCase()} • {activeModeObj.meta.toUpperCase()}
                      </span>
                      <span>{formatElapsed(QUEUE_TIMEOUT_SECONDS - queueElapsed)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-danger-soft"
                    onClick={() => onLeaveQueue(selectedMode, problemType)}
                  >
                    <X size={14} strokeWidth={2.2} />
                    cancel
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  className="cta-idle-stack"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <button
                    type="button"
                    className="btn-aurora find-match-btn"
                    onClick={() => onFindMatch(selectedMode, problemType)}
                    disabled={!socketReady}
                  >
                    <Swords size={16} strokeWidth={2.2} />
                    {socketReady ? "FIND A MATCH" : "CONNECTING..."}
                  </button>
                  {queueMessage ? (
                    <div className="queue-notice">{queueMessage}</div>
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ---- BELOW THE FOLD: SPACIOUS POTD + LEADERBOARD + STATS ---- */}
      <section className="lobby-below-fold-wide">
        <ProblemOfTheDay potd={potd} solved={potdSolved} onSolve={onSolvePotd} />

        <div className="intel-grid">
          <LeaderboardPanel
            leaderboard={leaderboard}
            myId={myId}
            boardFilter={boardFilter}
            onFilterChange={setBoardFilter}
          />

          <aside className="intel-side">
            <RatingChartCard
              elo={myElo}
              rank={myRank}
              wins={myWins}
              losses={myLosses}
            />
            <RankTiersCard elo={myElo} />
          </aside>
        </div>

        <div className="tmux-bar" aria-hidden="true">
          <div className="tmux-left">
            <span className="tmux-seg">bitfight</span>
            <span className="tmux-seg is-dim">{activeModeObj.id}</span>
          </div>
          <div className="tmux-right">
            <span className="tmux-seg">{myElo} elo</span>
          </div>
        </div>
      </section>
    </div>
  );
}
