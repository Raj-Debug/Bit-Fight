import mongoose from "mongoose";

const sampleTestCaseSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    output: { type: String, required: true },
    explanation: { type: String },
  },
  { _id: false }
);

const hiddenTestCaseSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    output: { type: String, required: true },
  },
  { _id: false }
);

const codeByLanguageSchema = new mongoose.Schema(
  {
    cpp: { type: String },
    javascript: { type: String },
    python: { type: String },
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    problemtype: {
      type: String,
      enum: ["dsa", "codeforces"],
      default: "dsa",
      lowercase: true,
      trim: true,
      required: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: true,
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    timeLimit: {
      type: Number,
      default: 2,
    },
    memoryLimit: {
      type: Number,
      default: 256,
    },
    starterCode: {
      type: codeByLanguageSchema,
    },
    driverCode: {
      type: codeByLanguageSchema,
      select: false,
    },
    sampleTestCases: {
      type: [sampleTestCaseSchema],
      default: [],
    },
    hiddenTestCases: {
      type: [hiddenTestCaseSchema],
      select: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Problem", problemSchema);