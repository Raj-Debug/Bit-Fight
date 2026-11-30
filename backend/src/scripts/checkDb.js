import "dotenv/config";
import mongoose from "mongoose";
import Problem from "../models/Problem.js";

async function checkDb() {
  await mongoose.connect(process.env.MONGO_URI);

  const total = await Problem.countDocuments();
  const byType = await Problem.aggregate([
    { $group: { _id: "$problemtype", count: { $sum: 1 } } },
  ]);
  const byDifficulty = await Problem.aggregate([
    { $group: { _id: { problemtype: "$problemtype", difficulty: "$difficulty" }, count: { $sum: 1 } } },
    { $sort: { "_id.problemtype": 1, "_id.difficulty": 1 } },
  ]);
  const missingDriver = await Problem.countDocuments({
    problemtype: "dsa",
    $or: [
      { "driverCode.cpp": { $exists: false } },
      { "driverCode.cpp": "" },
    ],
  });
  const sampleTitles = await Problem.find({}, "title slug problemtype difficulty")
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  console.log("=== PROBLEM DB SUMMARY ===");
  console.log("Total problems:", total);
  console.log("By problemtype:", byType);
  console.log("By type + difficulty:", byDifficulty);
  console.log("DSA missing driverCode.cpp:", missingDriver);
  console.log("Latest 10 problems:", sampleTitles);

  await mongoose.disconnect();
}

checkDb().catch((err) => {
  console.error(err);
  process.exit(1);
});