import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Clock, LogOut, Play, Send, Code2 } from "lucide-react";
import Editor from "@monaco-editor/react";
import { BrandMark } from "./components/BrandMark";
import MatchOverModal from "./components/MatchOverModal";
import { fighterId, runPotdCode, submitPotdCode } from "./utils/api";

const CRITICAL_SECONDS = 60;




const STARTER_TEMPLATES = {
  javascript: `const fs = require("fs");

function solve() {
  const input = fs.readFileSync(0, "utf8").trim();
  // Write your solution here and print to stdout
  console.log(input);
}

solve();
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Read from stdin and write your result to stdout
    string line;
    while (getline(cin, line)) {
        cout << line << "\\n";
    }
    return 0;
}
`,
  python: `import sys

def solve():
    data = sys.stdin.read().strip()
    # Write your solution here and print to stdout
    if data:
        print(data)

if __name__ == "__main__":
    solve()
`,
};

function getInitialCodeByLang(problem) {
  const problemtype = problem?.problemtype || "dsa";
  if (problemtype === "dsa" && problem?.starterCode && typeof problem.starterCode === "object") {
    return {
      cpp: problem.starterCode.cpp ?? STARTER_TEMPLATES.cpp,
      javascript: problem.starterCode.javascript ?? STARTER_TEMPLATES.javascript,
      python: problem.starterCode.python ?? STARTER_TEMPLATES.python,
    };
  }
  return { ...STARTER_TEMPLATES };
}

function formatCountdown(endTime) {
  if (!endTime) return "--:--";

  const remaining = new Date(endTime).getTime() - Date.now();
  const clamped = Math.max(0, remaining);

  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function remainingSeconds(endTime) {
  if (!endTime) return null;
  return Math.max(0, Math.floor((new Date(endTime).getTime() - Date.now()) / 1000));
}

function describeExamples(examples) {
  if (!Array.isArray(examples)) return [];

  return examples
    .map((example, index) => {
      if (typeof example === "string") {
        return { key: `example-${index}`, index: index + 1, text: example };
      }

      if (example && typeof example === "object") {
        const input = example.input ?? example.stdin ?? example.Input;
        const output = example.output ?? example.stdout ?? example.Output;
        const explanation = example.explanation ?? example.Explanation;

        if (input !== undefined || output !== undefined || explanation !== undefined) {
          return {
            key: `example-${index}`,
            index: index + 1,
            input: input !== undefined ? asText(input) : null,
            output: output !== undefined ? asText(output) : null,
            explanation: explanation !== undefined ? asText(explanation) : null,
          };
        }

        return { key: `example-${index}`, index: index + 1, text: JSON.stringify(example) };
      }

      return null;
    })
    .filter(Boolean);
}

function asText(value) {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function formatCfMath(expr) {
  let out = String(expr)
    .replace(/\\(?:text|texttt|mathrm|mathbf)\{([^}]*)\}/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)")
    .replace(/\\sqrt\{([^}]*)\}/g, "sqrt($1)")
    .replace(/\\leq?/g, "≤")
    .replace(/\\geq?/g, "≥")
    .replace(/\\neq?/g, "≠")
    .replace(/\\lt\b/g, "<")
    .replace(/\\gt\b/g, ">")
    .replace(/\\cdot\b/g, "·")
    .replace(/\\times\b/g, "×")
    .replace(/\\oplus\b/g, "⊕")
    .replace(/\\bmod\b/g, "mod")
    .replace(/\\pmod\{([^}]*)\}/g, "(mod $1)")
    .replace(/\\rightarrow\b|\\to\b/g, "→")
    .replace(/\\leftarrow\b/g, "←")
    .replace(/\\ldots\b|\\dots\b|\\cdots\b/g, "…")
    .replace(/\\infty\b/g, "∞")
    .replace(/\\lfloor\b/g, "⌊")
    .replace(/\\rfloor\b/g, "⌋")
    .replace(/\\lceil\b/g, "⌈")
    .replace(/\\rceil\b/g, "⌉")
    .replace(/\\sum\b/g, "∑")
    .replace(/\\prod\b/g, "∏")
    .replace(/\\min\b/g, "min")
    .replace(/\\max\b/g, "max")
    .replace(/\\log\b/g, "log")
    .replace(/\\in\b/g, "∈")
    .replace(/\\notin\b/g, "∉")
    .replace(/\\,/g, " ")
    .replace(/\\;/g, " ")
    .replace(/\\([%$&#_])/g, "$1")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return out;
}

function renderInlineMarkdown(text) {
  const tokens = String(text).split(/(\$\$\$[\s\S]+?\$\$\$|\$\$[\s\S]+?\$\$|`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("$$$") && part.endsWith("$$$") && part.length >= 6) {
      return (
        <code className="inline-code" key={idx}>
          {formatCfMath(part.slice(3, -3))}
        </code>
      );
    }
    if (part.startsWith("$$") && part.endsWith("$$") && part.length >= 4) {
      return (
        <code className="inline-code" key={idx}>
          {formatCfMath(part.slice(2, -2))}
        </code>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code className="inline-code" key={idx}>
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function parseInlineExample(lines, index) {
  let input = null;
  let output = null;
  let explanation = null;
  const extra = [];
  let activeField = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const inputMatch = line.match(/^(?:\*\*)?Input:?(?:\*\*)?\s*(.*)$/i);
    const outputMatch = line.match(/^(?:\*\*)?Output:?(?:\*\*)?\s*(.*)$/i);
    const expMatch = line.match(/^(?:\*\*)?Explanation:?(?:\*\*)?\s*(.*)$/i);

    if (inputMatch) {
      activeField = "input";
      input = inputMatch[1];
    } else if (outputMatch) {
      activeField = "output";
      output = outputMatch[1];
    } else if (expMatch) {
      activeField = "explanation";
      explanation = expMatch[1];
    } else if (activeField === "input") {
      input = input ? `${input}\n${line}` : line;
    } else if (activeField === "output") {
      output = output ? `${output}\n${line}` : line;
    } else if (activeField === "explanation") {
      explanation = explanation ? `${explanation} ${line}` : line;
    } else {
      extra.push(line);
    }
  }

  if (input !== null || output !== null || explanation !== null) {
    return {
      key: `inline-ex-${index}`,
      index,
      input: input || null,
      output: output || null,
      explanation: explanation || null,
    };
  }

  if (extra.length > 0) {
    return {
      key: `inline-ex-${index}`,
      index,
      text: extra.join("\n"),
    };
  }

  return null;
}

function parseBlocks(sLines) {
  const blocks = [];
  let i = 0;

  while (i < sLines.length) {
    const trimmed = sLines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines = [];
      i += 1;
      while (i < sLines.length && !sLines[i].trim().startsWith("```")) {
        codeLines.push(sLines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ type: "code", content: codeLines.join("\n") });
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < sLines.length && /^[-*•]\s+/.test(sLines[i].trim())) {
        items.push(sLines[i].trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < sLines.length && /^\d+\.\s+/.test(sLines[i].trim())) {
        items.push(sLines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    const paraLines = [];
    while (
      i < sLines.length &&
      sLines[i].trim() !== "" &&
      !sLines[i].trim().startsWith("```") &&
      !/^[-*•]\s+/.test(sLines[i].trim()) &&
      !/^\d+\.\s+/.test(sLines[i].trim())
    ) {
      paraLines.push(sLines[i].trim());
      i += 1;
    }
    blocks.push({ type: "paragraph", content: paraLines.join(" ") });
  }

  return blocks;
}

function parseProblemDescription(description) {
  if (!description) {
    return { introBlocks: [], inlineExamples: [], ioSections: [], constraintBlocks: [], otherSections: [] };
  }

  const lines = String(description).replace(/\r\n/g, "\n").split("\n");
  const rawSections = [];
  let current = { kind: "intro", title: null, lines: [] };

  for (const line of lines) {
    const trimmed = line.trim();
    const boldHeading = trimmed.match(/^\*\*([^*]+)\*\*:?$/);
    const mdHeading = trimmed.match(/^#{1,4}\s+(.+)$/);
    const exampleHeading = trimmed.match(/^(?:\*\*)?Example(?:\s+(\d+))?:?(?:\*\*)?$/i);
    const constraintsHeading = trimmed.match(/^(?:\*\*)?(Constraints?):?(?:\*\*)?$/i);
    const ioHeading = trimmed.match(/^(Input|Output):?$/i);
    const noteHeading = trimmed.match(/^(?:\*\*)?(Follow[- ]?up|Note):?(?:\*\*)?\s*(.*)$/i);

    if (exampleHeading) {
      rawSections.push(current);
      current = { kind: "example", title: trimmed, lines: [] };
    } else if (constraintsHeading) {
      rawSections.push(current);
      current = { kind: "constraints", title: "Constraints", lines: [] };
    } else if (ioHeading) {
      rawSections.push(current);
      current = { kind: "io", title: ioHeading[1], lines: [] };
    } else if (mdHeading || boldHeading) {
      const headingText = (mdHeading?.[1] || boldHeading?.[1]).trim();
      rawSections.push(current);
      const kind = /constraint/i.test(headingText)
        ? "constraints"
        : /(stdin|stdout|input|output|format)/i.test(headingText)
          ? "io"
          : "other";
      current = { kind, title: headingText, lines: [] };
    } else if (noteHeading && !noteHeading[2]) {
      rawSections.push(current);
      current = { kind: "other", title: noteHeading[1], lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  rawSections.push(current);

  const introBlocks = [];
  const inlineExamples = [];
  const ioSections = [];
  const constraintBlocks = [];
  const otherSections = [];

  for (const sec of rawSections) {
    if (!sec.lines.some((l) => l.trim() !== "")) continue;

    if (sec.kind === "intro") {
      introBlocks.push(...parseBlocks(sec.lines));
    } else if (sec.kind === "example") {
      const parsed = parseInlineExample(sec.lines, inlineExamples.length + 1);
      if (parsed) inlineExamples.push(parsed);
    } else if (sec.kind === "constraints") {
      const nonEmpty = sec.lines.filter((l) => l.trim() !== "");
      const hasBullets = nonEmpty.some((l) => /^[-*•]\s+/.test(l.trim()));
      if (!hasBullets && nonEmpty.length > 0) {
        constraintBlocks.push({
          type: "list",
          ordered: false,
          items: nonEmpty.map((l) => l.trim()),
        });
      } else {
        constraintBlocks.push(...parseBlocks(sec.lines));
      }
    } else if (sec.kind === "io") {
      ioSections.push({ title: sec.title, blocks: parseBlocks(sec.lines) });
    } else {
      otherSections.push({ title: sec.title, blocks: parseBlocks(sec.lines) });
    }
  }

  return { introBlocks, inlineExamples, ioSections, constraintBlocks, otherSections };
}

function TestCaseVerdict({ result, index }) {
  const passed = Boolean(result.passed);
  const status = result.status || (passed ? "Passed" : "Failed");

  return (
    <div className={`case-row ${passed ? "is-pass" : "is-fail"}`}>
      <div className={`case-status ${passed ? "is-pass" : "is-fail"}`}>
        Case {String(index + 1).padStart(2, "0")} — {passed ? "Passed" : "Failed"} ({status})
      </div>

      {result.input !== undefined && (
        <div className="case-line">
          <b>Input:</b> {asText(result.input)}
        </div>
      )}
      {result.expectedOutput !== undefined && (
        <div className="case-line">
          <b>Expected:</b> {asText(result.expectedOutput)}
        </div>
      )}
      {result.actualOutput !== undefined && (
        <div className="case-line">
          <b>Output:</b> {asText(result.actualOutput)}
        </div>
      )}

      {(result.time !== undefined || result.memory !== undefined) && (
        <div className="case-line">
          {result.time !== undefined ? <span>Time: {result.time}s </span> : null}
          {result.memory !== undefined ? <span>Memory: {result.memory}</span> : null}
        </div>
      )}

      {result.errorOutput ? <pre className="console-pre">{result.errorOutput}</pre> : null}
    </div>
  );
}

function OutputBox({ output }) {
  if (!output) {
    return <p className="console-empty">No output yet. Run or submit your code.</p>;
  }

  if (output.kind === "error") {
    return (
      <div className="case-row is-error">
        <div className="case-status is-fail">{output.title}</div>
        <div className="case-line">{output.message}</div>
      </div>
    );
  }

  if (output.kind === "run") {
    const results = Array.isArray(output.data?.results) ? output.data.results : [];

    if (results.length === 0) {
      return <p className="console-empty">No results returned.</p>;
    }

    return (
      <div>
        {results.map((result, index) => (
          <TestCaseVerdict key={index} result={result} index={index} />
        ))}
      </div>
    );
  }

  const submission = output.data?.submission || {};
  const passed = submission.passedTestCases ?? 0;
  const total = submission.totalTestCases ?? 0;
  const accepted = String(submission.status || "").toLowerCase() === "accepted";

  return (
    <div>
      <div className={`verdict ${accepted ? "is-pass" : "is-fail"}`}>
        <div className={`verdict-status ${accepted ? "is-pass" : "is-fail"}`}>
          {submission.status || "Unknown"}
        </div>
        <div className="verdict-meta">
          {passed}/{total} test cases passed
          {submission.executionTime !== undefined ? ` · ${submission.executionTime}s` : ""}
          {submission.memory !== undefined ? ` · ${submission.memory}KB` : ""}
        </div>
      </div>

      {output.data?.errorOutput ? (
        <pre className="console-pre">{output.data.errorOutput}</pre>
      ) : null}
    </div>
  );
}

export default function Arena({ match, socket, user, onBackToLobby, onPotdSolved }) {
  const isPotd = Boolean(match?.isPotd);
  const problem = match?.problem || {};
  const matchKey = match?.matchId ? String(match.matchId) : "active";
  const codeStorageKey = `bitfight_code_${matchKey}`;
  const langStorageKey = `bitfight_lang_${matchKey}`;

  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem(langStorageKey);
      return saved && saved in STARTER_TEMPLATES ? saved : "javascript";
    } catch {
      return "javascript";
    }
  });
  const [codeByLang, setCodeByLang] = useState(() => {
    const initial = getInitialCodeByLang(problem);
    try {
      const raw = localStorage.getItem(codeStorageKey);
      if (!raw) return initial;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object"
        ? { ...initial, ...parsed }
        : initial;
    } catch {
      return initial;
    }
  });
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState(null);
  const [matchEnd, setMatchEnd] = useState(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [timeLeft, setTimeLeft] = useState(() => formatCountdown(match?.endsAt));
  const [secondsLeft, setSecondsLeft] = useState(() => remainingSeconds(match?.endsAt));

  const sourceCode = codeByLang[language] ?? "";

  useEffect(() => {
    try {
      localStorage.setItem(langStorageKey, language);
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [langStorageKey, language]);

  useEffect(() => {
    try {
      localStorage.setItem(codeStorageKey, JSON.stringify(codeByLang));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [codeStorageKey, codeByLang]);

  useEffect(() => {
    if (!matchEnd) return;
    try {
      localStorage.removeItem("bitfight_in_match");
      localStorage.removeItem(codeStorageKey);
      localStorage.removeItem(langStorageKey);
    } catch {
      // Ignore storage errors
    }
  }, [matchEnd, codeStorageKey, langStorageKey]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(formatCountdown(match?.endsAt));
      setSecondsLeft(remainingSeconds(match?.endsAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [match?.endsAt]);

  useEffect(() => {
    if (!socket) return;

    function handleRunResult(data) {
      setBusy(false);
      setOutput({ kind: "run", data });
    }

    function handleRunError(data) {
      setBusy(false);
      setOutput({ kind: "error", title: "Run Error", message: data?.message });
    }

    function handleSubmissionResult(data) {
      setBusy(false);
      setOutput({ kind: "submission", data });
    }

    function handleSubmissionError(data) {
      setBusy(false);
      setOutput({ kind: "error", title: "Submission Error", message: data?.message });
    }

    function handleMatchEnd(data) {
      setBusy(false);
      setMatchEnd(data);
    }

    function handleMatchError(data) {
      setBusy(false);
      setOutput({ kind: "error", title: "Match Error", message: data?.message });
    }

    socket.on("run_result", handleRunResult);
    socket.on("run_error", handleRunError);
    socket.on("submission_result", handleSubmissionResult);
    socket.on("submission_error", handleSubmissionError);
    socket.on("match_end", handleMatchEnd);
    socket.on("match_error", handleMatchError);

    return () => {
      socket.off("run_result", handleRunResult);
      socket.off("run_error", handleRunError);
      socket.off("submission_result", handleSubmissionResult);
      socket.off("submission_error", handleSubmissionError);
      socket.off("match_end", handleMatchEnd);
      socket.off("match_error", handleMatchError);
    };
  }, [socket]);

  function handleCodeChange(value) {
    setCodeByLang((prev) => ({
      ...prev,
      [language]: value ?? "",
    }));
  }

  async function handleRunCode() {
    if (isPotd) {
      const token = localStorage.getItem("token");
      if (!token) return;
      setBusy(true);
      setOutput(null);
      try {
        const data = await runPotdCode(token, {
          problemId: problem._id,
          language,
          sourceCode,
        });
        setOutput({ kind: "run", data });
      } catch (err) {
        setOutput({ kind: "error", title: "Run Error", message: err.message });
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!socket) return;
    setBusy(true);
    setOutput(null);
    socket.emit("run_code", { matchId: match.matchId, language, sourceCode });
  }

  async function handleSubmitCode() {
    if (isPotd) {
      const token = localStorage.getItem("token");
      if (!token) return;
      setBusy(true);
      setOutput(null);
      try {
        const data = await submitPotdCode(token, {
          problemId: problem._id,
          language,
          sourceCode,
        });
        setOutput({ kind: "submission", data });
        if (data?.solved) {
          onPotdSolved?.(match.problemId || problem._id);
        }
      } catch (err) {
        setOutput({ kind: "error", title: "Submission Error", message: err.message });
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!socket) return;
    setBusy(true);
    setOutput(null);
    socket.emit("submit_code", { matchId: match.matchId, language, sourceCode });
  }

  function handleConfirmForfeit() {
    if (!socket) return;
    setConfirmQuit(false);
    socket.emit("forfeit_match", { matchId: match.matchId });
  }

  if (matchEnd) {
    return (
      <MatchOverModal
        matchEnd={matchEnd}
        user={user}
        onBackToLobby={onBackToLobby}
      />
    );
  }

  const problemType = problem.problemtype === "codeforces" ? "codeforces" : "dsa";
  const myId = fighterId(user);
  const opponent = Array.isArray(match?.players)
    ? match.players.find((p) => fighterId(p) !== myId)
    : null;
  const opponentName = opponent?.username || null;
  const canSubmit = !busy && sourceCode.trim() !== "";
  const isCritical = secondsLeft !== null && secondsLeft <= CRITICAL_SECONDS;
  const parsed = parseProblemDescription(problem.description);
  const sampleCases = describeExamples(problem.sampleTestCases || problem.examples);
  const examples = parsed.inlineExamples.length > 0 ? parsed.inlineExamples : sampleCases;

  return (
    <div className="arena">
      <header className="arena-hud">
        <div className="arena-hud-left">
          <BrandMark size="sm" />
          <span className="arena-problem-name">{problem.title || "1v1 Problem"}</span>
          <span className={`problemtype-badge ${problemType === "codeforces" ? "is-codeforces" : "is-dsa"}`}>
            {problemType === "codeforces" ? "CODEFORCES" : "DSA"}
          </span>
          {problem.difficulty ? (
            <span className="difficulty-pill">
              {String(problem.difficulty).toUpperCase()}
            </span>
          ) : null}
        </div>

        <div className="arena-hud-right">
          {isPotd ? (
            <>
              <span className="timer">DAILY PRACTICE</span>
              <button
                type="button"
                className="btn-secondary"
                onClick={onBackToLobby}
              >
                <LogOut size={14} strokeWidth={2.2} />
                Back to Lobby
              </button>
            </>
          ) : (
            <>
              {opponentName ? (
                <span className="opponent-pill" title={`Playing against ${opponentName}`}>
                  <span className="opponent-vs">VS</span> {opponentName}
                </span>
              ) : null}

              <motion.div
                className={`timer ${isCritical ? "is-critical" : ""}`}
                animate={isCritical ? { opacity: [1, 0.5, 1] } : { opacity: 1 }}
                transition={{ duration: 1, repeat: isCritical ? Infinity : 0 }}
                aria-label="Match countdown timer"
              >
                <Clock size={15} strokeWidth={2.2} />
                {timeLeft}
              </motion.div>

              {confirmQuit ? (
                <div className="quit-confirm-group">
                  <button
                    type="button"
                    className="btn-danger-soft"
                    onClick={handleConfirmForfeit}
                  >
                    Confirm Quit
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setConfirmQuit(false)}
                  >
                    Stay
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn-danger-soft"
                  onClick={() => setConfirmQuit(true)}
                >
                  <LogOut size={14} strokeWidth={2.2} />
                  Quit
                </button>
              )}
            </>
          )}
        </div>
      </header>

      <div className="arena-split">
        <section className="arena-left">
          <div className="pane-header">Problem Description</div>

          <div className="problem-scroll">
            <h1 className="problem-title-lg">{problem.title || "1v1 Problem"}</h1>
            <div className="problem-meta-row">
              {problem.difficulty ? (
                <span className="difficulty-pill">
                  {String(problem.difficulty).toUpperCase()}
                </span>
              ) : null}
              {problem.timeLimit ? (
                <span className="problem-meta-chip">{problem.timeLimit}s TIME</span>
              ) : null}
              {problem.memoryLimit ? (
                <span className="problem-meta-chip">{problem.memoryLimit} MB</span>
              ) : null}
              {Array.isArray(problem.tags) &&
                problem.tags.map((tag) => (
                  <span className="problem-tag-chip" key={tag}>
                    {tag}
                  </span>
                ))}
            </div>

            {/* 1. Description (clean, unboxed) */}
            <div className="problem-desc-flow">
              {parsed.introBlocks.map((block, bIdx) => {
                if (block.type === "code") {
                  return (
                    <pre className="problem-code-inline" key={bIdx}>
                      {block.content}
                    </pre>
                  );
                }
                if (block.type === "list") {
                  const ListTag = block.ordered ? "ol" : "ul";
                  return (
                    <ListTag className="problem-list" key={bIdx}>
                      {block.items.map((item, itemIdx) => (
                        <li key={itemIdx}>{renderInlineMarkdown(item)}</li>
                      ))}
                    </ListTag>
                  );
                }
                return (
                  <p className="problem-para" key={bIdx}>
                    {renderInlineMarkdown(block.content)}
                  </p>
                );
              })}
            </div>

            {/* 2. Examples (Box 1 — single unified examples section) */}
            <div className="problem-group">
              <div className="problem-subhead">EXAMPLES</div>
              <div className="examples-box">
                {examples.length > 0 ? (
                  examples.map((example) => (
                    <div className="example-case-row" key={example.key}>
                      <div className="example-case-tag">
                        EXAMPLE {example.index}
                      </div>
                      {example.text ? (
                        <pre className="example-raw">{example.text}</pre>
                      ) : (
                        <div className="example-io-rows">
                          {example.input !== null ? (
                            <div className="example-io-line">
                              <span className="example-io-key">Input</span>
                              <code className="example-io-code">{example.input}</code>
                            </div>
                          ) : null}
                          {example.output !== null ? (
                            <div className="example-io-line">
                              <span className="example-io-key">Output</span>
                              <code className="example-io-code">{example.output}</code>
                            </div>
                          ) : null}
                          {example.explanation ? (
                            <div className="example-exp-line">
                              <span className="example-io-key">Explain</span>
                              <span className="example-exp-text">
                                {renderInlineMarkdown(example.explanation)}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="example-empty">No examples provided.</div>
                )}
              </div>
            </div>

            {/* 3. Stdin / Stdout & I/O Format (unboxed editorial layout) */}
            {[...parsed.ioSections, ...parsed.otherSections].map((section, idx) => (
              <div className="problem-group" key={`io-${idx}`}>
                <div className="problem-subhead">{section.title.toUpperCase()}</div>
                <div className="problem-io-editorial">
                  {section.blocks.map((block, bIdx) => {
                    if (block.type === "code") {
                      return (
                        <pre className="problem-format-strip" key={bIdx}>
                          {block.content}
                        </pre>
                      );
                    }
                    if (block.type === "list") {
                      const ListTag = block.ordered ? "ol" : "ul";
                      return (
                        <ListTag className="problem-list" key={bIdx}>
                          {block.items.map((item, itemIdx) => (
                            <li key={itemIdx}>{renderInlineMarkdown(item)}</li>
                          ))}
                        </ListTag>
                      );
                    }
                    return (
                      <p className="problem-para-muted" key={bIdx}>
                        {renderInlineMarkdown(block.content)}
                      </p>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* 4. Constraints (Box 2 — always last, yellow heading) */}
            {parsed.constraintBlocks.length > 0 ? (
              <div className="problem-group">
                <div className="problem-subhead">CONSTRAINTS</div>
                <div className="constraints-box">
                  {parsed.constraintBlocks.map((block, bIdx) => {
                    if (block.type === "list") {
                      return (
                        <ul className="constraints-list" key={bIdx}>
                          {block.items.map((item, itemIdx) => (
                            <li key={itemIdx}>{renderInlineMarkdown(item)}</li>
                          ))}
                        </ul>
                      );
                    }
                    return (
                      <p className="constraints-para" key={bIdx}>
                        {renderInlineMarkdown(block.content)}
                      </p>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className="arena-right">
          <div className="editor-toolbar">
            <div className="toolbar-left">
              <span className="toolbar-label">
                <Code2 size={14} strokeWidth={2.2} />
                <label htmlFor="language-select">Language</label>
              </span>
              <select
                id="language-select"
                className="lang-select"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                <option value="cpp">C++</option>
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
              </select>
            </div>

            {busy ? <span className="busy-tag">EXECUTING...</span> : null}
          </div>

          <div className="editor-shell">
            <Editor
              height="100%"
              theme="vs-dark"
              language={language}
              value={sourceCode}
              onChange={handleCodeChange}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                padding: { top: 12 },
              }}
            />
          </div>

          <div className="console">
            <div className="console-bar">
              <span>Test Cases / Console</span>
              <span>{busy ? "Running" : "Idle"}</span>
            </div>
            <div className="console-scroll" aria-live="polite">
              <OutputBox output={output} />
            </div>
          </div>

          <div className="action-strip">
            <button
              type="button"
              className="btn-aurora"
              onClick={handleRunCode}
              disabled={!canSubmit}
            >
              <Play size={15} strokeWidth={2.4} />
              {busy ? "Running..." : "Run Code"}
            </button>
            <button
              type="button"
              className="btn-mint"
              onClick={handleSubmitCode}
              disabled={!canSubmit}
            >
              <Send size={15} strokeWidth={2.4} />
              {busy ? "Submitting..." : "Submit"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
