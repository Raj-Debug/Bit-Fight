import Problem from "../models/Problem.js";
import { toSafeProblem } from "./match.service.js";
import {
  runSampleCasesForProblem,
  evaluateAllCasesForProblem,
} from "./submissionService.js";

function getUtcDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function hashDateKey(dateKey) {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  return hash >>> 0;
}

export async function getProblemOfTheDay() {
  const total = await Problem.countDocuments();
  if (total === 0) {
    return null;
  }

  const dateKey = getUtcDateKey();
  const index = hashDateKey(dateKey) % total;
  const [problem] = await Problem.find().sort({ _id: 1 }).skip(index).limit(1);

  if (!problem) {
    return null;
  }

  return {
    date: dateKey,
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
