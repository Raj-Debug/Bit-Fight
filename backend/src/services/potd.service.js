import Problem from "../models/Problem.js";
import redis from "../config/redis.js";
import { toSafeProblem } from "./match.service.js";
import {
  runSampleCasesForProblem,
  evaluateAllCasesForProblem,
} from "./submissionService.js";

const POTD_KEY = "potd:current";
const POTD_TTL_SECONDS = 24 * 60 * 60; // 24 hours

export async function getProblemOfTheDay() {
  let problem = null;

  try {
    const cachedId = await redis.get(POTD_KEY);
    if (cachedId) {
      problem = await Problem.findById(cachedId);
    }
  } catch (err) {
    console.warn("POTD Redis read error:", err.message);
  }

  if (!problem) {
    const [randomProblem] = await Problem.aggregate([{ $sample: { size: 1 } }]);
    if (!randomProblem) {
      return null;
    }
    problem = randomProblem;

    try {
      await redis.set(POTD_KEY, String(problem._id), "EX", POTD_TTL_SECONDS);
    } catch (err) {
      console.warn("POTD Redis write error:", err.message);
    }
  }

  return {
    problem: toSafeProblem(problem),
  };
}

export async function runPotd({ problemId, language, sourceCode }) {
  const problem = await Problem.findById(problemId).select("+driverCode");
  if (!problem) {
    throw new Error("Problem not found");
  }

  return runSampleCasesForProblem({ problem, language, sourceCode });
}

export async function submitPotd({ problemId, language, sourceCode }) {
  const problem = await Problem.findById(problemId).select("+driverCode +hiddenTestCases");
  if (!problem) {
    throw new Error("Problem not found");
  }

  const evaluation = await evaluateAllCasesForProblem({ problem, language, sourceCode });

  return {
    submission: {
      status: evaluation.status,
      passedTestCases: evaluation.passedTestCases,
      totalTestCases: evaluation.totalTestCases,
      executionTime: evaluation.executionTime,
      memoryUsed: evaluation.memoryUsed,
    },
    errorOutput: evaluation.errorOutput,
    solved: evaluation.status === "Accepted",
  };
}
