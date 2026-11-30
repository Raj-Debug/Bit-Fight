import fs from "fs";

const QUOTAS = { easy: 34, medium: 33, hard: 33 };
const counts = { easy: 0, medium: 0, hard: 0 };
const BATCH_SIZE = 5;
const MAX_OFFSET = 20000;
const OUT_FILE = "codeforces.json";
const BASE_URL =
  "https://datasets-server.huggingface.co/rows?dataset=open-r1/codeforces&config=verifiable&split=train";

function mapDifficulty(rating) {
  if (rating <= 1100) return "easy";
  if (rating <= 1500) return "medium";
  return "hard";
}

function saveProgress(problems) {
  fs.writeFileSync(OUT_FILE, JSON.stringify(problems, null, 2), "utf8");
}

async function fetchBatch(offset) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${BASE_URL}&offset=${offset}&length=${BATCH_SIZE}`);
    if (res.ok) return await res.json();

    const text = await res.text();
    if (res.status === 422) return null;
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      continue;
    }
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return null;
}

async function run() {
  const problems = [];
  let offset = 0;

  while (problems.length < 100 && offset < MAX_OFFSET) {
    const data = await fetchBatch(offset);
    offset += BATCH_SIZE;

    if (!data) continue;
    const rows = data.rows || [];
    if (rows.length === 0) break;

    for (const item of rows) {
      if (problems.length >= 100) break;
      const row = item.row;
      const rating = Number(row.rating);

      if (
        row.input_mode !== "stdio" ||
        row.generated_checker ||
        row.interaction_format ||
        !row.official_tests_complete ||
        !Array.isArray(row.examples) ||
        row.examples.length === 0 ||
        !Array.isArray(row.official_tests) ||
        row.official_tests.length < 3 ||
        !rating ||
        !row.title ||
        !row.description
      ) {
        continue;
      }

      const diff = mapDifficulty(rating);
      if (counts[diff] >= QUOTAS[diff]) continue;

      problems.push({
        id: row.id,
        title: row.title,
        rating,
        difficulty: diff,
        tags: row.tags || [],
        time_limit: row.time_limit || 2,
        memory_limit: row.memory_limit || 256,
        description: row.description,
        input_format: row.input_format || "",
        output_format: row.output_format || "",
        note: row.note || "",
        examples: row.examples,
        official_tests: row.official_tests.slice(0, 15),
      });

      counts[diff] += 1;
      console.log(`Collected ${problems.length}/100`, counts);

      if (problems.length % 5 === 0) {
        saveProgress(problems);
      }
    }
  }

  saveProgress(problems);
  console.log(`Saved ${problems.length} problems to ${OUT_FILE}`);
}

run().catch((err) => {
  console.error("Error:", err);
  process.exitCode = 1;
});