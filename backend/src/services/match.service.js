import Problem from "../models/Problem.js";
import Match from "../models/Match.js";
import { getMatchDurationMs } from "./matchTimer.service.js";

function toSafeProblem(problem) {
  const safe = {
    _id: problem._id,
    title: problem.title,
    problemtype: problem.problemtype || "dsa",
    slug: problem.slug,
    description: problem.description,
    difficulty: problem.difficulty,
    tags: problem.tags,
    timeLimit: problem.timeLimit,
    memoryLimit: problem.memoryLimit,
    sampleTestCases: problem.sampleTestCases,
  };

  if (safe.problemtype === "dsa" && problem.starterCode) {
    safe.starterCode = problem.starterCode;
  }

  return safe;
}

async function createMatch(
  player1Id,
  player2Id,
  selectedMode = "medium",
  problemtype = "dsa",
  { isBotMatch = false } = {}
) {
  const [problem] = await Problem.aggregate([
    { $match: { problemtype, difficulty: selectedMode } },
    { $sample: { size: 1 } },
  ]);

  if (!problem) {
    throw new Error(`No ${problemtype} (${selectedMode}) problems found in database`);
  }

  const safeProblem = toSafeProblem(problem);

  const durationMs = getMatchDurationMs(selectedMode);
  const startedAt = new Date();
  const endsAt = new Date(startedAt.getTime() + durationMs);

  const match = await Match.create({
    players: [player1Id, player2Id],
    problems: [problem._id],
    startedAt,
    isBotMatch,
  });
  await match.populate("players", "username stats.elo isBot");

  return { match, safeProblem, endsAt, durationMs };
}

async function forfeitMatch({ matchId, userId }) {
  const match = await Match.findById(matchId);
  if (!match) {
    throw new Error(`Match with ID ${matchId} not found`);
  }
  if (match.endedAt) {
    throw new Error(`Match with ID ${matchId} has already ended`);
  }

  const isPlayer = match.players.some(
    (id) => id.toString() === userId.toString()
  );
  if (!isPlayer) {
    throw new Error("You are not a player in this match");
  }

  const opponentId = match.players.find(
    (id) => id.toString() !== userId.toString()
  );

  const updatedMatch = await Match.findOneAndUpdate(
    { _id: matchId, endedAt: null },
    {
      winner: opponentId,
      endedAt: new Date(),
      endReason: "forfeit",
    },
    { new: true }
  );

  if (!updatedMatch) {
    throw new Error("Match has already ended");
  }

  return { match: updatedMatch, winner: opponentId };
}
async function getActiveMatchForUser(userId) {
  const match = await Match.findOne({
    players: userId,
    endedAt: null,
    endReason: null,
  })
    .populate("problems")
    .populate("players", "username stats.elo isBot")
    .sort({ startedAt: -1 });

  if (!match || !match.problems?.length) {
    return null;
  }

  const problem = match.problems[0];
  const durationMs = getMatchDurationMs(problem.difficulty);
  const endsAtMs = new Date(match.startedAt).getTime() + durationMs;

  if (endsAtMs <= Date.now()) {
    return null;
  }

  return {
    match,
    safeProblem: toSafeProblem(problem),
    endsAt: new Date(endsAtMs),
  };
}

export { createMatch, forfeitMatch, getActiveMatchForUser, toSafeProblem };

