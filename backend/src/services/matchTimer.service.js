import Match from "../models/Match.js";
import { applyMatchResult } from "./elo.service.js";

export const MATCH_DURATION_MS = 15 * 60 * 1000; // 15 minutes fallback

export const MODE_DURATION_MS = {
  easy: 10 * 60 * 1000,   // 10 minutes (Blitz)
  medium: 20 * 60 * 1000, // 20 minutes (Standard)
  hard: 30 * 60 * 1000,   // 30 minutes (Hardcore)
};

export function getMatchDurationMs(mode) {
  return MODE_DURATION_MS[mode] || MATCH_DURATION_MS;
}

const activeTimers = new Map();
const disconnectTimers = new Map();

export function startMatchTimer(io, matchId, durationMs = MATCH_DURATION_MS) {
  const key = matchId.toString();

  // Clear any existing timer for this match just in case
  clearMatchTimer(key);

  const timer = setTimeout(async () => {
    activeTimers.delete(key);

    try {
      const updatedMatch = await Match.findOneAndUpdate(
        { _id: matchId, endedAt: null },
        {
          winner: null,
          endedAt: new Date(),
          endReason: "timeout",
        },
        { new: true }
      );

      if (updatedMatch) {
        const ratingChanges = await applyMatchResult(updatedMatch);

        io.to(`match:${key}`).emit("match_end", {
          matchId: key,
          winner: null,
          endReason: "timeout",
          ratingChanges,
        });
      }
    } catch (err) {
      console.error(`Error handling timeout for match ${key}:`, err.message);
    }
  }, durationMs);

  activeTimers.set(key, timer);
}

export function clearMatchTimer(matchId) {
  const key = matchId.toString();
  const timer = activeTimers.get(key);

  if (timer) {
    clearTimeout(timer);
    activeTimers.delete(key);
  }
}

export function startDisconnectTimer(userId, matchId, onExpire) {}