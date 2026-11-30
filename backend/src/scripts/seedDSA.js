import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import Problem from "../models/Problem.js";

const MAX_TEST_BYTES = 50_000;

function cleanText(text = "") {
  return String(text)
    .replace(/\$\$\$(.*?)\$\$\$/gs, "`$1`")
    .replace(/\$\$(.*?)\$\$/gs, "`$1`")
    .trim();
}

function normalizeIO(str = "") {
  return String(str).replace(/\r\n/g, "\n").trim();
}

function buildDescription(row) {
  const parts = [cleanText(row.description)];
  if (row.input_format) parts.push(`**Input**\n${cleanText(row.input_format)}`);
  if (row.output_format) parts.push(`**Output**\n${cleanText(row.output_format)}`);
  if (row.note) parts.push(`**Note**\n${cleanText(row.note)}`);
  return parts.filter(Boolean).join("\n\n");
}

function makeSlug(row) {
  const idPart = String(row.id || "cf").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const titlePart = String(row.title || "problem")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `cf-${idPart}-${titlePart}`.slice(0, 80);
}

async function seedCf() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to DB:", mongoose.connection.name);

  const filePath = path.resolve("codeforces.json");
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));

  let count = 0;
  let skipped = 0;

  for (const row of raw) {
    const sampleTestCases = (row.examples || [])
      .filter((tc) => tc?.input != null && tc?.output != null)
      .map((tc) => ({
        input: normalizeIO(tc.input),
        output: normalizeIO(tc.output),
      }));

    const hiddenTestCases = (row.official_tests || [])
      .filter((tc) => tc?.input != null && tc?.output != null)
      .map((tc) => ({
        input: normalizeIO(tc.input),
        output: normalizeIO(tc.output),
      }))
      .filter(
        (tc) =>
          tc.input.length <= MAX_TEST_BYTES && tc.output.length <= MAX_TEST_BYTES
      );

    if (!sampleTestCases.length || !hiddenTestCases.length) {
      skipped += 1;
      continue;
    }

    const slug = makeSlug(row);

    await Problem.updateOne(
      { slug },
      {
        $set: {
          title: row.title.trim(),
          problemtype: "codeforces",
          slug,
          description: buildDescription(row),
          difficulty: row.difficulty,
          tags: Array.isArray(row.tags) ? row.tags : [],
          timeLimit: Number(row.time_limit) || 2,
          memoryLimit: Number(row.memory_limit) || 256,
          sampleTestCases,
          hiddenTestCases,
        },
      },
      { upsert: true }
    );

    count += 1;
  }

  console.log(`Seeded ${count} Codeforces problems (skipped ${skipped}).`);
  await mongoose.disconnect();
}

seedCf().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});