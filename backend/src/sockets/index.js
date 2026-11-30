import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Match from "../models/Match.js";
import {
  joinQueue,
  leaveQueue,
  VALID_PROBLEM_TYPES,
  VALID_MODES,
} from "../services/matchmaking.service.js";
import { createMatch, forfeitMatch } from "../services/match.service.js";
import { submitCode } from "../services/submissionService.js";
import { clearMatchTimer } from "../services/matchTimer.service.js";
import { applyMatchResult } from "../services/elo.service.js";
import { runCode } from "../services/submissionService.js";
import { startMatchTimer } from "../services/matchTimer.service.js";
import { corsOptions } from "../config/cors.js";
import {
  getOrCreateBotUser,
  startBotSolveTimer,
  clearBotTimer,
} from "../services/bot.service.js";
import { getActiveMatchForUser } from "../services/match.service.js";

const QUEUE_TIMEOUT_MS = 2 * 60 * 1000;
const queueTimers = new Map();

function clearQueueTimer(userId) {
  const key = String(userId);
  const existing = queueTimers.get(key);
  if (existing) {
    clearTimeout(existing);
    queueTimers.delete(key);
  }
}

export function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: corsOptions,
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", async(socket) => {
    console.log(`User connected: ${socket.userId} (${socket.id})`);
    socket.join(`user:${socket.userId}`);
       
 try {
  const active = await getActiveMatchForUser(socket.userId);

  if (active) {
    const { match, safeProblem, endsAt } = active;
    socket.join(`match:${match._id}`);

    socket.emit("match_start", {
      matchId: match._id,
      players: match.players,
      startedAt: match.startedAt,
      problem: safeProblem,
      endsAt,
      isBotMatch: Boolean(match.isBotMatch),
    });
  } else {
    socket.emit("no_active_match");
  }
} catch (err) {
  console.error("Failed to restore active match:", err);
  socket.emit("no_active_match");
}

  socket.on("join_queue", async (data) => {
  const rawMode = data?.mode;
  const rawType = data?.problemtype;
  const selectedMode = rawMode === undefined ? "medium" : String(rawMode).toLowerCase().trim();
  const problemtype = rawType === undefined ? "dsa" : String(rawType).toLowerCase().trim();

  if (!VALID_PROBLEM_TYPES.includes(problemtype)) {
    socket.emit("queue_error", { message: `Invalid problem type: ${problemtype}` });
    return;
  }
  if (!VALID_MODES.includes(selectedMode)) {
    socket.emit("queue_error", { message: `Invalid mode: ${selectedMode}` });
    return;
  }

  console.log("1. join_queue received from:", socket.userId, problemtype, selectedMode);

  try {
    const result = await joinQueue(socket.userId, selectedMode, problemtype);
    console.log("2. joinQueue result:", result);

    if (result.matched) {
      const [player1, player2] = result.players;
      const p1Id = player1._id || player1;
      const p2Id = player2._id || player2;

      // Stop timers for BOTH players so neither fires mid-match
      clearQueueTimer(p1Id);
      clearQueueTimer(p2Id);

      const { match, safeProblem, endsAt, durationMs } = await createMatch(
        p1Id,
        p2Id,
        selectedMode,
        problemtype
      );

      const matchRoom = `match:${match._id}`;
      io.in(`user:${p1Id}`).socketsJoin(matchRoom);
      io.in(`user:${p2Id}`).socketsJoin(matchRoom);

      io.to(matchRoom).emit("match_start", {
        matchId: match._id,
        players: match.players,
        startedAt: match.startedAt,
        problem: safeProblem,
        endsAt,
      });
      startMatchTimer(io, match._id, durationMs);
    } else {
      // Clear any leftover timer, then start a fresh 2-minute timeout
      clearQueueTimer(socket.userId);

      const timer = setTimeout(async () => {
        queueTimers.delete(String(socket.userId));
        try {
          await leaveQueue(socket.userId, selectedMode, problemtype);
          const botUser = await getOrCreateBotUser();
          const { match, safeProblem, endsAt, durationMs } = await createMatch(
            socket.userId,
            botUser._id,
            selectedMode,
            problemtype,
            { isBotMatch: true }
          );

          const matchRoom = `match:${match._id}`;
          io.in(`user:${socket.userId}`).socketsJoin(matchRoom);

          io.to(matchRoom).emit("match_start", {
            matchId: match._id,
            players: match.players,
            startedAt: match.startedAt,
            problem: safeProblem,
            endsAt,
            isBotMatch: true,
          });
          startMatchTimer(io, match._id, durationMs);
          startBotSolveTimer(io, match._id, botUser._id, durationMs, selectedMode);
        } catch (err) {
          console.error("bot fallback error:", err);
          socket.emit("queue_timeout", {
            message: "No opponent found. Try again or pick a different mode.",
          });
        }
      }, QUEUE_TIMEOUT_MS);

      queueTimers.set(String(socket.userId), timer);
      socket.emit("queue_waiting", { message: "Looking for an opponent..." });
    }
  } catch (err) {
    console.error("join_queue error:", err);
    socket.emit("queue_error", { message: "Failed to join queue" });
  }
});

    socket.on("leave_queue", async (data) => {
      const selectedMode = data?.mode;
      const problemtype = data?.problemtype;
      try {
        clearQueueTimer(socket.userId);
        await leaveQueue(socket.userId, selectedMode, problemtype);
        socket.emit("queue_left");
      } catch (err) {
        console.error("leave_queue error:", err);
      }
    });

    socket.on("submit_code", async ({ matchId, language, sourceCode }) => {
      try {
        const result = await submitCode({
          matchId,
          userId: socket.userId,
          language,
          sourceCode,
        });

        socket.emit("submission_result", {
          submission: result.submission,
          errorOutput: result.errorOutput,
        });

        if (result.matchEnded) {
          clearMatchTimer(matchId);
          clearBotTimer(matchId);
          const endedMatch = result.match || (await Match.findById(matchId));
          const ratingChanges = await applyMatchResult(endedMatch);

          io.to(`match:${matchId}`).emit("match_end", {
            matchId,
            winner: result.winner,
            endReason: "completed",
            ratingChanges,
            isBotMatch: Boolean(endedMatch?.isBotMatch),
          });
        }
      } catch (err) {
        socket.emit("submission_error", { message: err.message });
      }
    });

    socket.on("run_code", async ({ matchId, language, sourceCode }) => {
      try {
        const result = await runCode({
          matchId,
          userId: socket.userId,
          language,
          sourceCode,
        });

        socket.emit("run_result", result);
      } catch (err) {
        socket.emit("run_error", { message: err.message });
      }
    });

    socket.on("forfeit_match", async ({ matchId }) => {
      try {
        const result = await forfeitMatch({
          matchId,
          userId: socket.userId,
        });

        clearMatchTimer(matchId);
        clearBotTimer(matchId);
        const endedMatch = result.players ? result : await Match.findById(matchId);
        const ratingChanges = await applyMatchResult(endedMatch);

        io.to(`match:${matchId}`).emit("match_end", {
          matchId,
          winner: result.winner,
          endReason: "forfeit",
          forfeitedBy: socket.userId,
          ratingChanges,
          isBotMatch: Boolean(endedMatch?.isBotMatch),
        });
      } catch (err) {
        socket.emit("match_error", { message: err.message });
      }
    });

    socket.on("ping", () => {
      socket.emit("pong", { userId: socket.userId });
    });

    socket.on("disconnect", async (reason) => {
      console.log(`User disconnected: ${socket.userId} (${reason})`);
      try {
        clearQueueTimer(socket.userId);
        await leaveQueue(socket.userId);
      } catch (err) {
        console.error("disconnect cleanup error:", err);
      }
    });
  });

  return io;
}