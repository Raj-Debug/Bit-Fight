import "dotenv/config";
import mongoose from "mongoose";
import Problem from "src/models/Problem.js";
import User from "src/models/User.js";

async function clearUsersAndProblems() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to DB:", mongoose.connection.name);

  const [usersRes, problemsRes] = await Promise.all([
    User.deleteMany({}),
    Problem.deleteMany({}),
  ]);

  console.log("Deleted users:", usersRes.deletedCount);
  console.log("Deleted problems:", problemsRes.deletedCount);

  await mongoose.disconnect();
}

clearUsersAndProblems().catch((err) => {
  console.error("Failed to clear collections:", err);
  process.exit(1);
});