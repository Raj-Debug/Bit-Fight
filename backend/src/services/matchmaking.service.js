import redis from "../config/redis.js";

const VALID_PROBLEM_TYPES = ["dsa", "codeforces"];
const VALID_MODES = ["easy", "medium", "hard"];

function getQueueKey(problemtype, selectedMode) {
  return `matchmaking_queue:${problemtype}:${selectedMode}`;
}

async function joinQueue(userId, selectedMode = "medium", problemtype = "dsa") {
  if (!VALID_PROBLEM_TYPES.includes(problemtype)) {
    throw new Error(`Invalid problemtype: ${problemtype}`);
  }
  if (!VALID_MODES.includes(selectedMode)) {
    throw new Error(`Invalid mode: ${selectedMode}`);
  }

  const QUEUE_KEY = getQueueKey(problemtype, selectedMode);
  await redis.zadd(QUEUE_KEY, "NX", Date.now(), userId);

  const popped = await redis.zpopmin(QUEUE_KEY, 2);

  // Less than 4 items means we didn't get 2 full [userId, score] pairs
  if (popped.length < 4) {
    if (popped.length === 2) {
      // Put the single player back with their original timestamp (score)
      await redis.zadd(QUEUE_KEY, popped[1], popped[0]);
    }
    return { matched: false };
  }

  // Index 0 is Player 1's ID, Index 2 is Player 2's ID
  return {
    matched: true,
    players: [popped[0], popped[2]],
  };
}

async function leaveQueue(userId, selectedMode, problemtype) {
  if (
    VALID_PROBLEM_TYPES.includes(problemtype) &&
    VALID_MODES.includes(selectedMode)
  ) {
    await redis.zrem(getQueueKey(problemtype, selectedMode), userId);
    return;
  }

  const keys = [];
  for (const type of VALID_PROBLEM_TYPES) {
    for (const mode of VALID_MODES) {
      keys.push(getQueueKey(type, mode));
    }
  }
  await Promise.all(keys.map((key) => redis.zrem(key, userId)));
}

export { joinQueue, leaveQueue, VALID_PROBLEM_TYPES, VALID_MODES };
