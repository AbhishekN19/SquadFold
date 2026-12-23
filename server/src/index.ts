import express from "express";
import mongoose from "mongoose";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.js";
import friendsRouter from "./routes/friends.js";
import steamRouter from "./routes/steam.js";
import challengeRouter from "./routes/challenge.js";
import { startDailySteamSyncJob } from "./services/steamSync.js";
import twitchRouter from "./routes/twitch.js";

const app = express();
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 });
});

app.use("/api/auth", authRouter);
app.use("/api/friends", friendsRouter);
app.use("/api/steam", steamRouter);
app.use("/api/challenge", challengeRouter);
app.use("/api/twitch", twitchRouter);

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing in server/.env");

await mongoose.connect(uri);
console.log("MongoDB connected");

app.listen(4000, () => console.log("API on http://localhost:4000"));
startDailySteamSyncJob();
