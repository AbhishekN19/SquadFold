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
app.set("trust proxy", 1);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

function isAllowedOrigin(origin: string | undefined): origin is string {
  if (!origin) return false;
  if (allowedOrigins.includes(origin)) return true;
  return /^https:\/\/squad-?fold.*\.vercel\.app$/.test(origin);
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (isAllowedOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET,POST,PUT,DELETE,OPTIONS",
    );
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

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

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`API on http://localhost:${port}`));
startDailySteamSyncJob();
