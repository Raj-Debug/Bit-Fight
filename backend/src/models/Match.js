import mongoose from "mongoose";

const playerResultSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    solvedProblems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Problem",
      },
    ],
    lastSolveTime: {
      type: Date,
    },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    players: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      required: true,
    },
    problems: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],
      required: true,
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    endReason: {
      type: String,
      enum: ["completed", "timeout", "forfeit"],

    },
    playerResults: {
      type: [playerResultSchema],
      default: [],
    },
    startedAt: {
      type: Date,
      required: true,
    },
    endedAt: {
      type: Date,
    },
    isBotMatch: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Match", matchSchema);
