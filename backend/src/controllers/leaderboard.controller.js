import User from "../models/User.js";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function parseLimit(raw) {
  const parsed = Number.parseInt(raw, 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_LIMIT;
  }

  return Math.min(parsed, MAX_LIMIT);
}

export async function getLeaderboard(req, res) {
  const limit = parseLimit(req.query.limit);

  try {
    const players = await User.find({
      isBot: { $ne: true },
      isGuest: { $ne: true },
    })
      .select("username stats")
      .sort({ "stats.elo": -1, "stats.wins": -1 })
      .limit(limit)
      .lean();

    const leaderboard = players.map((player, index) => ({
      rank: index + 1,
      _id: player._id,
      username: player.username,
      stats: player.stats,
    }));

    res.status(200).json({ leaderboard });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
}
