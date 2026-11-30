import User from "../models/User.js";
import { calculateEloDelta } from "../utils/elo.js";

export async function applyMatchResult(match) {
  if (match.isBotMatch) return null;

  const [playerA, playerB] = await Promise.all([
    User.findById(match.players[0]),
    User.findById(match.players[1]),
  ]);

  if (!playerA || !playerB || playerA.isBot || playerB.isBot) return null;

  const winnerId = match.winner ? String(match.winner) : null;
  const aId = String(playerA._id);
  const bId = String(playerB._id);

  // 1 = A won, 0 = B won, 0.5 = draw
  const scoreA = winnerId === null ? 0.5 : winnerId === aId ? 1 : 0;

  const { deltaA, deltaB } = calculateEloDelta(
    playerA.stats.elo,
    playerB.stats.elo,
    scoreA
  );

  await Promise.all([
    User.findByIdAndUpdate(aId, {
      $inc: {
        "stats.elo": deltaA,
        "stats.wins": scoreA === 1 ? 1 : 0,
        "stats.losses": scoreA === 0 ? 1 : 0,
        "stats.draws": scoreA === 0.5 ? 1 : 0,
      },
    }),
    User.findByIdAndUpdate(bId, {
      $inc: {
        "stats.elo": deltaB,
        "stats.wins": scoreA === 0 ? 1 : 0,
        "stats.losses": scoreA === 1 ? 1 : 0,
        "stats.draws": scoreA === 0.5 ? 1 : 0,
      },
    }),
  ]);

  return {
    [aId]: { delta: deltaA, newElo: playerA.stats.elo + deltaA },
    [bId]: { delta: deltaB, newElo: playerB.stats.elo + deltaB },
  };
}