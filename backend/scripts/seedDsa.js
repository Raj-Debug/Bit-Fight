import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import Problem from "../models/Problem.js";

function ensurePlaceholder(driverStr = "") {
  if (!driverStr) return driverStr;
  if (driverStr.includes("__USER_CODE__")) return driverStr;
  return `__USER_CODE__\n\n${driverStr}`;
}

async function seedDsa() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to DB:", mongoose.connection.name);

  const filePath = path.resolve("problems.json");
  const problems = JSON.parse(fs.readFileSync(filePath, "utf8"));

  let count = 0;
  for (const p of problems) {
    const slug = String(p.slug || "").trim().toLowerCase();
    if (!slug) continue;

    const tags = Array.from(
      new Set([
        ...(Array.isArray(p.tags) ? p.tags : []),
        ...(p.problemtype && p.problemtype !== "dsa" ? [p.problemtype] : []),
      ])
    );

    const driverCode = {
      cpp: ensurePlaceholder(p.driverCode?.cpp),
      javascript: ensurePlaceholder(p.driverCode?.javascript),
      python: ensurePlaceholder(p.driverCode?.python),
    };

    await Problem.updateOne(
      { slug },
      {
        $set: {
          title: p.title.trim(),
          problemtype: "dsa",
          slug,
          description: p.description,
          difficulty: p.difficulty,
          tags,
          timeLimit: Number(p.timeLimit) || 2,
          memoryLimit: Number(p.memoryLimit) || 256,
          starterCode: p.starterCode,
          driverCode,
          sampleTestCases: p.sampleTestCases || [],
          hiddenTestCases: p.hiddenTestCases || [],
        },
      },
      { upsert: true }
    );

    count += 1;
  }

  console.log(`Seeded ${count} DSA problems from problems_3.json`);
  await mongoose.disconnect();
}

seedDsa().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});