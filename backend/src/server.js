import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import authRoutes from "./routes/auth.routes.js";
import leaderboardRoutes from "./routes/leaderboard.routes.js";
import potdRoutes from "./routes/potd.routes.js";
import { initSockets } from "./sockets/index.js";
import { corsOptions } from "./config/cors.js";

const app = express();

app.use(cors(corsOptions));
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/potd", potdRoutes);

const httpServer = http.createServer(app);

initSockets(httpServer);

const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  await connectRedis();

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start();
