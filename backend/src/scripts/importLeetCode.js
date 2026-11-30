import "dotenv/config";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Problem from "../models/Problem.js";

const DATASET_URL =
  "https://datasets-server.huggingface.co/rows?dataset=newfacade%2FLeetCodeDataset&config=default&split=train";

const PAGE_SIZE = 100;
const DEFAULT_LIMIT = 30;
const MAX_TESTS = 10;
const SAMPLE_COUNT = 2;
const MAX_VALUE_LENGTH = 4000;
const MAX_RETRIES = 4;
const RETRY_DELAY_MS = 2000;

const BLOCKED_TAGS = new Set([
  "Linked List",
  "Tree",
  "Binary Tree",
  "Binary Search Tree",
  "Design",
  "Interactive",
  "Database",
  "Shell",
  "Concurrency",
  "Iterator",
  "Graph",
]);

const BLOCKED_PHRASES = ["any order", "return any", "in-place"];

const JUDGE_ARTIFACT = /^(error\b|execution timed out|execution error|recursionerror)/i;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function parseLimitArg(argv) {
  const raw = argv.find((arg) => arg.startsWith("--limit="));
  if (!raw) {
    return DEFAULT_LIMIT;
  }

  const value = Number.parseInt(raw.slice("--limit=".length), 10);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_LIMIT;
}

async function fetchPage(offset) {
  const url = `${DATASET_URL}&offset=${offset}&length=${PAGE_SIZE}`;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const response = await fetch(url, { signal: AbortSignal.timeout(60000) });

    if (response.status === 429) {
      const retryAfter = Number.parseInt(response.headers.get("retry-after") ?? "", 10);
      const wait = Number.isFinite(retryAfter) ? retryAfter * 1000 : RETRY_DELAY_MS * (attempt + 1);
      console.warn(`Rate limited (429) at offset ${offset}. Retrying in ${wait}ms.`);
      await sleep(wait);
      continue;
    }

    if (!response.ok) {
      throw new Error(`Dataset request failed with HTTP ${response.status}`);
    }

    return response.json();
  }

  throw new Error(`Gave up fetching offset ${offset} after repeated 429 responses`);
}

function splitTopLevel(text) {
  const parts = [];
  let current = "";
  let depth = 0;
  let quote = null;
  let escaped = false;

  for (const ch of text) {
    if (escaped) {
      current += ch;
      escaped = false;
      continue;
    }

    if (quote) {
      current += ch;
      if (ch === "\\") {
        escaped = true;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === "[" || ch === "{" || ch === "(") {
      depth += 1;
      current += ch;
      continue;
    }

    if (ch === "]" || ch === "}" || ch === ")") {
      depth -= 1;
      current += ch;
      continue;
    }

    if (ch === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
      continue;
    }

    current += ch;
  }

  parts.push(current.trim());
  return parts.filter((part) => part.length > 0);
}

function splitAssignment(segment) {
  let depth = 0;
  let quote = null;
  let escaped = false;

  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (quote) {
      if (ch === "\\") {
        escaped = true;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (ch === "[" || ch === "{" || ch === "(") {
      depth += 1;
      continue;
    }

    if (ch === "]" || ch === "}" || ch === ")") {
      depth -= 1;
      continue;
    }

    if (ch === "=" && depth === 0) {
      const key = segment.slice(0, i).trim();
      const value = segment.slice(i + 1).trim();
      if (!/^[A-Za-z_]\w*$/.test(key) || value.length === 0) {
        return null;
      }
      return { key, value };
    }
  }

  return null;
}

function parsePythonValue(text) {
  let index = 0;

  const fail = (reason) => {
    throw new Error(reason);
  };

  const skipSpace = () => {
    while (index < text.length && /\s/.test(text[index])) {
      index += 1;
    }
  };

  const matchWord = (word) => {
    if (!text.startsWith(word, index)) {
      return false;
    }
    const after = text[index + word.length];
    if (after !== undefined && /[A-Za-z0-9_]/.test(after)) {
      return false;
    }
    index += word.length;
    return true;
  };

  const parseString = () => {
    const quote = text[index];
    index += 1;
    let value = "";

    while (index < text.length) {
      const ch = text[index];

      if (ch === "\\") {
        const next = text[index + 1];
        if (next === undefined) {
          fail("dangling escape");
        }
        if (next === "n" || next === "t" || next === "r") {
          value += next === "n" ? "\n" : next === "t" ? "\t" : "\r";
        } else {
          value += next;
        }
        index += 2;
        continue;
      }

      if (ch === quote) {
        index += 1;
        return value;
      }

      value += ch;
      index += 1;
    }

    return fail("unterminated string");
  };

  const parseNumber = () => {
    const start = index;

    if (text[index] === "-" || text[index] === "+") {
      index += 1;
    }

    while (index < text.length && /[0-9]/.test(text[index])) {
      index += 1;
    }

    if (text[index] === ".") {
      index += 1;
      while (index < text.length && /[0-9]/.test(text[index])) {
        index += 1;
      }
    }

    const raw = text.slice(start, index);
    const value = Number(raw);

    if (raw.length === 0 || !Number.isFinite(value)) {
      fail("invalid number");
    }

    return value;
  };

  const parseArray = () => {
    index += 1;
    const items = [];
    skipSpace();

    if (text[index] === "]") {
      index += 1;
      return items;
    }

    while (true) {
      items.push(parseValue());
      skipSpace();

      if (text[index] === ",") {
        index += 1;
        skipSpace();
        if (text[index] === "]") {
          index += 1;
          return items;
        }
        continue;
      }

      if (text[index] === "]") {
        index += 1;
        return items;
      }

      fail("malformed array");
    }
  };

  const parseValue = () => {
    skipSpace();
    const ch = text[index];

    if (ch === undefined) {
      fail("unexpected end of value");
    }

    if (ch === "[") {
      return parseArray();
    }

    if (ch === '"' || ch === "'") {
      return parseString();
    }

    if (matchWord("true") || matchWord("True")) {
      return true;
    }

    if (matchWord("false") || matchWord("False")) {
      return false;
    }

    if (matchWord("null") || matchWord("None")) {
      return null;
    }

    if (/[-+0-9]/.test(ch)) {
      return parseNumber();
    }

    return fail(`unexpected token "${ch}"`);
  };

  const value = parseValue();
  skipSpace();

  if (index !== text.length) {
    fail("trailing characters");
  }

  return value;
}

function isPlainString(value, insideArray) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return false;
  }

  if (/[\r\n]/.test(value)) {
    return false;
  }

  if (insideArray && /\s/.test(value)) {
    return false;
  }

  if (JUDGE_ARTIFACT.test(value)) {
    return false;
  }

  return true;
}

function isValidValue(value, insideArray = false) {
  if (value === null) {
    return false;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (typeof value === "boolean") {
    return true;
  }

  if (typeof value === "string") {
    return isPlainString(value, insideArray);
  }

  if (Array.isArray(value)) {
    if (insideArray) {
      return false;
    }

    return value.every((item) => {
      if (typeof item === "number") {
        return Number.isFinite(item);
      }
      return typeof item === "string" && isPlainString(item, true);
    });
  }

  return false;
}

function parseOutput(text) {
  try {
    return parsePythonValue(text);
  } catch {
    if (/^[[{"']/.test(text)) {
      return undefined;
    }
    return text;
  }
}

function formatStdin(values) {
  return values
    .map((value) => {
      if (Array.isArray(value)) {
        if (value.length === 0) {
          return "0";
        }
        return `${value.length}\n${value.join(" ")}`;
      }
      return String(value);
    })
    .join("\n");
}

function formatStdout(value) {
  if (Array.isArray(value)) {
    return value.join(" ");
  }
  return String(value);
}

function convertTestCase(entry) {
  const input = String(entry?.input ?? "");
  const output = String(entry?.output ?? "");

  if (input.length > MAX_VALUE_LENGTH || output.length > MAX_VALUE_LENGTH) {
    return null;
  }

  if (/[\r\n]/.test(input) || /[\r\n]/.test(output)) {
    return null;
  }

  const segments = splitTopLevel(input);
  if (segments.length === 0) {
    return null;
  }

  const args = [];
  for (const segment of segments) {
    const assignment = splitAssignment(segment);
    if (!assignment) {
      return null;
    }

    let value;
    try {
      value = parsePythonValue(assignment.value);
    } catch {
      return null;
    }

    if (!isValidValue(value)) {
      return null;
    }

    args.push({ name: assignment.key, value });
  }

  const outValue = parseOutput(output.trim());
  if (outValue === undefined || !isValidValue(outValue)) {
    return null;
  }

  const stdin = formatStdin(args.map((arg) => arg.value));
  const stdout = formatStdout(outValue);

  if (stdin.length === 0 || stdout.length === 0) {
    return null;
  }

  return { input: stdin, output: stdout, args, outValue };
}

function describeType(value) {
  if (Array.isArray(value)) {
    return value.some((item) => typeof item === "string")
      ? "array of strings"
      : "array of numbers";
  }
  if (typeof value === "number") {
    return Number.isInteger(value) ? "integer" : "float";
  }
  if (typeof value === "boolean") {
    return "boolean";
  }
  return "string";
}

function buildFormatSection(firstCase) {
  const lines = [
    "### Stdin / Stdout Format",
    "",
    "Read every value from stdin, in the order listed below. Each argument occupies its own block of lines.",
    "",
    "**Input**",
  ];

  firstCase.args.forEach((arg, position) => {
    const number = position + 1;

    if (Array.isArray(arg.value)) {
      const count = arg.value.length;
      const preview = count > 0 ? arg.value.join(" ") : "(nothing)";
      lines.push(
        `${number}. \`${arg.name}\` (${describeType(arg.value)}): line 1 is the count \`${count}\`; line 2 holds the values separated by single spaces, for example \`${preview}\`. If the array is empty, this block is only the line \`0\`.`
      );
      return;
    }

    lines.push(
      `${number}. \`${arg.name}\` (${describeType(arg.value)}): one line, for example \`${String(arg.value)}\`.`
    );
  });

  lines.push("");
  lines.push("**Output**");

  if (Array.isArray(firstCase.outValue)) {
    lines.push(
      "Print the values separated by single spaces, with no brackets. If the array is empty, print an empty line."
    );
  } else if (typeof firstCase.outValue === "boolean") {
    lines.push("Print `true` or `false` on a single line.");
  } else if (typeof firstCase.outValue === "number") {
    lines.push(`Print a single ${describeType(firstCase.outValue)} on one line.`);
  } else {
    lines.push("Print the string on a single line, without quotes.");
  }

  return lines.join("\n");
}

function toTitleCase(taskId) {
  return taskId
    .split("-")
    .map((word) => word.replace(/^(\d*)(.)/, (match, digits, first) => digits + first.toUpperCase()))
    .join(" ");
}

function passesFilters(row) {
  const difficulty = String(row?.difficulty ?? "");
  if (difficulty !== "Easy" && difficulty !== "Medium") {
    return false;
  }

  if (!Array.isArray(row.tags)) {
    return false;
  }

  if (row.tags.some((tag) => BLOCKED_TAGS.has(tag))) {
    return false;
  }

  const description = String(row.problem_description ?? "").toLowerCase();
  if (BLOCKED_PHRASES.some((phrase) => description.includes(phrase))) {
    return false;
  }

  return Array.isArray(row.input_output) && row.input_output.length >= 6;
}

function buildProblem(row) {
  const entries = row.input_output.slice(0, MAX_TESTS);
  const testCases = [];

  for (const entry of entries) {
    const converted = convertTestCase(entry);
    if (!converted) {
      return null;
    }
    testCases.push(converted);
  }

  if (testCases.length < 6) {
    return null;
  }

  const slug = String(row.task_id).toLowerCase().trim();
  const formatSection = buildFormatSection(testCases[0]);
  const description = `${String(row.problem_description ?? "").trim()}\n\n${formatSection}`;

  const doc = {
    slug,
    title: toTitleCase(row.task_id),
    description,
    difficulty: String(row.difficulty).toLowerCase(),
    tags: row.tags.filter((tag) => typeof tag === "string"),
    timeLimit: 2,
    memoryLimit: 256,
    sampleTestCases: testCases.slice(0, SAMPLE_COUNT).map((testCase) => ({
      input: testCase.input,
      output: testCase.output,
    })),
    hiddenTestCases: testCases.slice(SAMPLE_COUNT).map((testCase) => ({
      input: testCase.input,
      output: testCase.output,
    })),
  };

  return { doc, formatSection };
}

async function main() {
  const limit = parseLimitArg(process.argv);
  await connectDB();

  let offset = 0;
  let saved = 0;
  let skipped = 0;
  let firstImported = null;
  const seenSlugs = new Set();

  while (saved < limit) {
    let page;
    try {
      page = await fetchPage(offset);
    } catch (error) {
      console.error(`Failed to fetch offset ${offset}: ${error.message}`);
      break;
    }

    const rows = page.rows ?? [];
    if (rows.length === 0) {
      console.log(`Dataset ended at offset ${offset}.`);
      break;
    }

    for (const item of rows) {
      if (saved >= limit) {
        break;
      }

      const row = item.row;
      if (!passesFilters(row)) {
        skipped += 1;
        continue;
      }

      const built = buildProblem(row);
      if (!built || seenSlugs.has(built.doc.slug)) {
        skipped += 1;
        continue;
      }

      seenSlugs.add(built.doc.slug);
      await Problem.updateOne({ slug: built.doc.slug }, { $set: built.doc }, { upsert: true });
      saved += 1;

      if (!firstImported) {
        firstImported = built;
      }
    }

    console.log(
      `Page offset=${offset}: ${rows.length} rows read, ${saved} saved, ${skipped} skipped so far.`
    );
    offset += PAGE_SIZE;
  }

  console.log(`\nImported: ${saved}`);
  console.log(`Skipped: ${skipped}`);

  if (firstImported) {
    const sample = firstImported.doc.sampleTestCases[0];
    console.log("\n--- First imported problem ---");
    console.log(`Title: ${firstImported.doc.title}`);
    console.log(`Slug: ${firstImported.doc.slug}`);
    console.log("sampleTestCases[0]:");
    console.log(`  input:  ${JSON.stringify(sample.input)}`);
    console.log(`  output: ${JSON.stringify(sample.output)}`);
    console.log("");
    console.log(firstImported.formatSection);
  } else {
    console.log("\nNo problems were imported.");
  }

  await mongoose.connection.close();
  process.exit(0);
}

const isEntryPoint =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntryPoint) {
  main().catch(async (error) => {
    console.error(`Import failed: ${error.message}`);
    await mongoose.connection.close().catch(() => {});
    process.exit(1);
  });
}

export { convertTestCase, passesFilters, buildProblem, parsePythonValue, splitTopLevel };
