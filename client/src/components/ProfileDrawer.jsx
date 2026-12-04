import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Trophy, Swords, Target, X, Pencil, Check } from "lucide-react";
import { TIERS, tierFor } from "../utils/api";

export default function ProfileDrawer({ open, onClose, user, myRank, onUpdateUsername }) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(user?.username || "");
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    setDraftName(user?.username || "");
    setNameError("");
  }, [user?.username, open]);

  async function handleSaveName(e) {
    e.preventDefault();
    if (!onUpdateUsername) return;
    setNameError("");
    setSaving(true);
    try {
      await onUpdateUsername(draftName.trim());
      setEditing(false);
    } catch (err) {
      setNameError(err.message || "Could not update username");
    } finally {
      setSaving(false);
    }
  }
  const elo = user.rating ?? user.stats?.elo ?? 1200;
  const wins = user.wins ?? user.stats?.wins ?? 0;
  const losses = user.losses ?? user.stats?.losses ?? 0;
  const matchesPlayed = user.matchesPlayed ?? user.stats?.matchesPlayed;
  const totalGames = wins + losses;
  const winRate =
    matchesPlayed !== undefined && matchesPlayed > 0
      ? Math.round((wins / matchesPlayed) * 100)
      : totalGames > 0
        ? Math.round((wins / totalGames) * 100)
        : null;

  const tier = tierFor(elo);
  const tierFloor = tier.min;
  const tierCeil = tier.next;
  const progress = tierCeil
    ? Math.max(0, Math.min(100, ((elo - tierFloor) / (tierCeil - tierFloor)) * 100))
    : 100;

  const monogram = (user.username || user.email || "?").charAt(0).toUpperCase();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.aside
            className="profile-drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            aria-label="My Profile"
          >
            <div className="drawer-head">
              <span className="drawer-title">Fighter Profile</span>
              <button
                type="button"
                className="btn-icon"
                onClick={onClose}
                aria-label="Close profile drawer"
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <div className="drawer-body">
              <div className="dossier-head">
                <div className="monogram">{monogram}</div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  {editing ? (
                    <form onSubmit={handleSaveName} style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                      <input
                        type="text"
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        placeholder="Choose username"
                        maxLength={20}
                        autoFocus
                        style={{
                          flex: 1,
                          minWidth: 0,
                          padding: "0.3rem 0.5rem",
                          background: "var(--bg)",
                          border: "1.5px solid var(--px)",
                          color: "var(--text)",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.82rem",
                        }}
                      />
                      <button
                        type="submit"
                        className="btn-secondary"
                        disabled={saving}
                        aria-label="Save username"
                        style={{ padding: "0.32rem 0.55rem" }}
                      >
                        <Check size={14} strokeWidth={2.4} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => {
                          setEditing(false);
                          setNameError("");
                          setDraftName(user.username || "");
                        }}
                        aria-label="Cancel edit"
                      >
                        <X size={14} strokeWidth={2.2} />
                      </button>
                    </form>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                      <div className="dossier-name">{user.username || "Unnamed"}</div>
                      {onUpdateUsername ? (
                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => setEditing(true)}
                          title="Choose username"
                          aria-label="Choose username"
                          style={{ width: 26, height: 26 }}
                        >
                          <Pencil size={12} strokeWidth={2.2} />
                        </button>
                      ) : null}
                    </div>
                  )}
                  {nameError ? (
                    <div style={{ color: "var(--crimson)", fontSize: "0.72rem", marginTop: "0.25rem" }}>
                      {nameError}
                    </div>
                  ) : null}
                  {user.email && !user.isGuest ? <div className="dossier-email">{user.email}</div> : null}
                </div>
              </div>

              <div>
                <span className="pixel-pill">TIER · {tier.name}</span>
              </div>

              <div className="stat-matrix">
                <div className="stat-cell">
                  <div className="stat-key">
                    <Zap size={12} strokeWidth={2.2} style={{ color: "var(--gold)" }} /> ELO
                  </div>
                  <div className="stat-val" style={{ color: "var(--sky)" }}>{elo}</div>
                </div>
                <div className="stat-cell">
                  <div className="stat-key">
                    <Trophy size={12} strokeWidth={2.2} style={{ color: "var(--ember)" }} /> Rank
                  </div>
                  <div className="stat-val" style={{ color: "var(--gold)" }}>
                    {myRank ? `#${myRank}` : "#--"}
                  </div>
                </div>
                <div className="stat-cell">
                  <div className="stat-key">
                    <Swords size={12} strokeWidth={2.2} style={{ color: "var(--text-secondary)" }} /> Record
                  </div>
                  <div className="stat-val">{`${wins}W / ${losses}L`}</div>
                </div>
                <div className="stat-cell">
                  <div className="stat-key">
                    <Target size={12} strokeWidth={2.2} style={{ color: "var(--mint)" }} /> Win Rate
                  </div>
                  <div className="stat-val" style={{ color: "var(--mint)" }}>
                    {winRate === null ? "--%" : `${winRate}%`}
                  </div>
                </div>
              </div>

              <div className="tier-bar-wrap">
                <div className="tier-bar-label">
                  <span>
                    {tierCeil
                      ? `${elo} / ${tierCeil} to ${TIERS[TIERS.indexOf(tier) + 1].name}`
                      : `${elo} · Apex Tier`}
                  </span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <div className="tier-bar">
                  <div className="tier-bar-fill" style={{ width: `${progress}%` }} />
                </div>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
