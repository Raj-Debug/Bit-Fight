import Match from "../models/Match.js";
import Problem from "../models/Problem.js";
import Submission from "../models/Submission.js";
import { runTestCase, LANGUAGE_IDS } from "./judge0.service.js";

function normalizeOutput(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .trim();
}

function buildRunnableCode(problem, language, sourceCode) {
  const problemtype = problem.problemtype || "dsa";

  if (problemtype === "codeforces") {
    return sourceCode;
  }

  if (problemtype === "dsa") {
    const driver = problem.driverCode?.[language];
    if (!driver) {
      throw new Error(`Language "${language}" is not supported for this DSA problem`);
    }
    return driver.replace(/(?:\/\/|#)\s*__USER_CODE__|__USER_CODE__/, () => sourceCode);
  }

  throw new Error(`Unsupported problem type: ${problemtype}`);
}

function isTestCasePassed(result, expectedOutput) {
  if (result.status?.id === 3) {
    return true;
  }
  if (result.status?.id === 4) {
    return normalizeOutput(result.stdout) === normalizeOutput(expectedOutput);
  }
  return false;
}

async function loadAuthorizedMatchAndProblem(matchId, userId) {
  const match = await Match.findById(matchId);
  if (!match) {
    throw new Error(`Match with ID ${matchId} not found`);
  }
  if (match.endedAt) {
    throw new Error(`Match with ID ${matchId} has already ended`);
  }

  const isPlayer = match.players.some((id) => id.toString() === userId.toString());
  if (!isPlayer) {
    throw new Error("You are not a player in this match");
  }

  const problem = await Problem.findById(match.problems[0]).select("+driverCode +hiddenTestCases");
  if (!problem) {
    throw new Error("Problem not found");
  }

  return { match, problem };
}

export { normalizeOutput, buildRunnableCode, isTestCasePassed };

export async function runSampleCasesForProblem({ problem, language, sourceCode }) {
  const languageId = LANGUAGE_IDS[language];
  if (!languageId) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const runnableCode = buildRunnableCode(problem, language, sourceCode);
  const results = [];

  for (const tc of problem.sampleTestCases || []) {
    const normalizedExpected = normalizeOutput(tc.output);
    const result = await runTestCase({
      sourceCode: runnableCode,
      languageId,
      stdin: tc.input,
      expectedOutput: normalizedExpected,
      timeLimit: problem.timeLimit,
      memoryLimit: problem.memoryLimit,
    });

    const passed = isTestCasePassed(result, normalizedExpected);

    results.push({
      input: tc.input,
      expectedOutput: tc.output,
      actualOutput: result.stdout || "",
      passed,
      status: passed ? "Accepted" : result.status?.description || "Wrong Answer",
      errorOutput: result.stderr || result.compile_output || result.message || null,
      time: parseFloat(result.time) || 0,
      memory: Number(result.memory) || 0,
    });

    if (result.status?.id === 6) {
      break;
    }
  }

  return { results };
}

export async function evaluateAllCasesForProblem({ problem, language, sourceCode }) {
  const languageId = LANGUAGE_IDS[language];
  if (!languageId) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const runnableCode = buildRunnableCode(problem, language, sourceCode);
  const allTestCases = [...(problem.sampleTestCases || []), ...(problem.hiddenTestCases || [])];

  let passedTestCases = 0;
  let maxTime = 0;
  let maxMemory = 0;
  let finalStatus = "Accepted";
  let errorOutput = null;

  for (const tc of allTestCases) {
    const normalizedExpected = normalizeOutput(tc.output);
    const result = await runTestCase({
      sourceCode: runnableCode,
      languageId,
      stdin: tc.input,
      expectedOutput: normalizedExpected,
      timeLimit: problem.timeLimit,
      memoryLimit: problem.memoryLimit,
    });

    maxTime = Math.max(maxTime, parseFloat(result.time) || 0);
    maxMemory = Math.max(maxMemory, Number(result.memory) || 0);

    if (isTestCasePassed(result, normalizedExpected)) {
      passedTestCases += 1;
    } else {
      finalStatus = result.status?.description || "Wrong Answer";
      errorOutput = result.stderr || result.compile_output || result.message || null;
      break;
    }
  }

  return {
    status: finalStatus,
    passedTestCases,
    totalTestCases: allTestCases.length,
    executionTime: maxTime,
    memoryUsed: maxMemory,
    errorOutput,
  };
}

export async function submitCode({ matchId, userId, language, sourceCode }) {
  const { problem } = await loadAuthorizedMatchAndProblem(matchId, userId);
  const evaluation = await evaluateAllCasesForProblem({ problem, language, sourceCode });

  const submission = await Submission.create({
    match: matchId,
    user: userId,
    problem: problem._id,
    language,
    sourceCode,
    status: evaluation.status,
    passedTestCases: evaluation.passedTestCases,
    totalTestCases: evaluation.totalTestCases,
    executionTime: evaluation.executionTime,
    memoryUsed: evaluation.memoryUsed,
  });

  let updatedMatch = null;
  if (evaluation.status === "Accepted") {
    updatedMatch = await Match.findOneAndUpdate(
      { _id: matchId, endedAt: null },
      {
        winner: userId,
        endedAt: new Date(),
        endReason: "completed",
      },
      { new: true }
    );
  }

  return {
    submission,
    errorOutput: evaluation.errorOutput,
    matchEnded: Boolean(updatedMatch),
    winner: updatedMatch ? userId : null,
  };
}

export async function runCode({ matchId, userId, language, sourceCode }) {
  const { problem } = await loadAuthorizedMatchAndProblem(matchId, userId);
  return runSampleCasesForProblem({ problem, language, sourceCode });
}
