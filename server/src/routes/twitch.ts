import { Router } from "express";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import {
  connectTwitchChannel,
  disconnectTwitchChannel,
  nextHigherLowerTurn,
  pickHigherLower,
  startTwitchGame,
  stopTwitchGame,
  subscribeToRoom,
  toggleTugPause,
  type TwitchGameType,
} from "../services/twitchChatService.js";
import { User } from "../models/User.js";
import { getChannelLifetimeLeaderboard } from "../services/twitchChatService.js";
const router = Router();
router.use(requireAuth);

router.get("/stream", (req: AuthRequest, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const unsubscribe = subscribeToRoom(req.userId!, res);
  req.on("close", unsubscribe);
});

router.post("/connect", async (req: AuthRequest, res) => {
  const { channel } = req.body ?? {};
  if (!channel || typeof channel !== "string") {
    res.status(400).json({ error: "Twitch channel name is required" });
    return;
  }

  try {
    const state = await connectTwitchChannel(req.userId!, channel);
    res.json(state);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to connect to Twitch",
    });
  }
});

router.post("/disconnect", async (req: AuthRequest, res) => {
  await disconnectTwitchChannel(req.userId!);
  res.json({ ok: true });
});

router.post("/game/start", async (req: AuthRequest, res) => {
  const { gameType } = req.body ?? {};
  if (
    gameType !== "tug_of_war" &&
    gameType !== "higher_lower" &&
    gameType !== "word_scramble"
  ) {
    res.status(400).json({ error: "Invalid gameType" });
    return;
  }

  try {
    const state = await startTwitchGame(
      req.userId!,
      gameType as TwitchGameType,
    );
    res.json(state);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to start game",
    });
  }
});

router.post("/game/pick", (req: AuthRequest, res) => {
  const { choice } = req.body ?? {};
  if (choice !== "higher" && choice !== "lower") {
    res.status(400).json({ error: "Choice must be 'higher' or 'lower'" });
    return;
  }

  try {
    const state = pickHigherLower(req.userId!, choice);
    res.json(state);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to submit pick",
    });
  }
});

router.post("/game/next", async (req: AuthRequest, res) => {
  try {
    const state = await nextHigherLowerTurn(req.userId!);
    res.json(state);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to advance turn",
    });
  }
});

router.post("/game/pause", (req: AuthRequest, res) => {
  try {
    const state = toggleTugPause(req.userId!);
    res.json(state);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to toggle pause",
    });
  }
});

router.post("/game/stop", (req: AuthRequest, res) => {
  const state = stopTwitchGame(req.userId!);
  res.json(state);
});
router.put("/link", async (req: AuthRequest, res) => {
  const raw = req.body?.channel;
  if (!raw || typeof raw !== "string") {
    res.status(400).json({ error: "Twitch channel name is required" });
    return;
  }

  const channel = raw.trim().toLowerCase().replace(/^#/, "");
  if (!channel) {
    res.status(400).json({ error: "Twitch channel name is required" });
    return;
  }

  await User.findByIdAndUpdate(req.userId, { twitchChannel: channel });
  res.json({ ok: true, twitchChannel: channel });
});

router.delete("/link", async (req: AuthRequest, res) => {
  await User.findByIdAndUpdate(req.userId, { $unset: { twitchChannel: 1 } });
  res.json({ ok: true });
});

router.get("/leaderboard", async (req: AuthRequest, res) => {
  const queryChannel =
    typeof req.query.channel === "string"
      ? req.query.channel.trim().toLowerCase().replace(/^#/, "")
      : "";

  let channel = queryChannel;
  if (!channel) {
    const user = await User.findById(req.userId).select("twitchChannel").lean();
    channel = user?.twitchChannel ?? "";
  }

  if (!channel) {
    res.json({ channel: null, leaderboard: [] });
    return;
  }

  const leaderboard = await getChannelLifetimeLeaderboard(channel);
  res.json({ channel, leaderboard });
});
export default router;
