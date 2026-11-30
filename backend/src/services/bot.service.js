import bcrypt from "bcrypt";
import crypto from "crypto";
import User from "../models/User.js";
import Match from "../models/Match.js";
import { clearMatchTimer } from "./matchTimer.service.js";

const BOT_EMAIL = "bitbot@bitfight.local";
const BOT_USERNAME = "BitBot";
const botTimers = new Map();

const BOT_SOLVE_RANGE_MS = {
  easy: [150_000, 270_000],   // 2.5 - 4.5 min
  medium: [300_000, 510_000], // 5.0 - 8.5 min
  hard: [480_000, 780_000],   // 8.0 - 13.0 min
};

export async function getOrCreateBotUser() {
  let bot = await User.findOne({ email: BOT_EMAIL });
  if (bot) return bot;

  const randomSecret = crypto.randomBytes(24).toString("hex");
  const passwordHash = await bcrypt.hash(randomSecret, 10);

  bot = await User.findOneAndUpdate(
    { email: BOT_EMAIL },
    {
      $setOnInsert: {
        username: BOT_USERNAME,
        email: BOT_EMAIL,
        password: passwordHash,
        isBot: true,
        stats: { elo: 1200, wins: 0, losses: 0, draws: 0 },
      },
    },
    { upsert: true, new: true }
  );

  return bot;
}

export function clearBotTimer(matchId) {
  const key = matchId.toString();
  const existing = botTimers.get(key);
  if (existing) {
    clearTimeout(existing);
    botTimers.delete(key);
  }
}

export function startBotSolveTimer(io, matchId, botUserId, durationMs, selectedMode = "medium") {
  const key = matchId.toString();
  clearBotTimer(key);

  const [minMs, maxMs] = BOT_SOLVE_RANGE_MS[selectedMode] || BOT_SOLVE_RANGE_MS.medium;
  const rawDelay = minMs + Math.floor(Math.random() * (maxMs - minMs));
  const safeDelay = Math.max(30_000, Math.min(rawDelay, durationMs - 15_000));

  const timer = setTimeout(async () => {
    botTimers.delete(key);
    try {
      const updatedMatch = await Match.findOneAndUpdate(
        { _id: matchId, endedAt: null },
        {
          winner: botUserId,
          endedAt: new Date(),
          endReason: "completed",
        },
        { new: true }
      );

      if (updatedMatch) {
        clearMatchTimer(key);
        io.to(`match:${key}`).emit("match_end", {
          matchId: key,
          winner: botUserId,
          endReason: "completed",
          ratingChanges: null,
          isBotMatch: true,
        });
      }
    } catch (err) {
      console.error(`Bot solve timer error for match ${key}:`, err.message);
    }
  }, safeDelay);

  botTimers.set(key, timer);
}
