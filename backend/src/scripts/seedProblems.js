import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Problem from "../models/Problem.js";
import starterProblems from "../data/starterProblems.js";

async function seedProblems() {
  await connectDB();

  const operations = starterProblems.map((problem) => ({
    updateOne: {
      filter: { slug: problem.slug },
      update: { $set: problem },
      upsert: true,
    },
  }));

  const result = await Problem.bulkWrite(operations);

  console.log(`Problems inserted: ${result.upsertedCount}`);
  console.log(`Problems updated: ${result.modifiedCount}`);

  await mongoose.connection.close();
  process.exit(0);
}

seedProblems().catch(async (error) => {
  console.error(`Seeding failed: ${error.message}`);
  await mongoose.connection.close();
  process.exit(1);
});
