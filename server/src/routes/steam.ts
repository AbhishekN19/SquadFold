import { Router } from "express";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { User } from "../models/User";
import { Friendship } from "../models/Friendship.js";
import { PlaytimeSnapshot } from "../models/PlaytimeSnapshot.js";
import { syncUserSteamPlaytime } from "../services/steamSync.js";

const router = Router();
const STEAM_OPENID_URL = "https://steamcommunity.com/openid/login";

function getClientUrl(): string {
  return (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
}

router.get("/auth", requireAuth, (_req, res) => {
  const clientUrl = getClientUrl();
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": `${clientUrl}/api/steam/callback`,
    "openid.realm": clientUrl,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });

  res.redirect(`${STEAM_OPENID_URL}?${params.toString()}`);
});

router.get("/callback", requireAuth, async (req: AuthRequest, res) => {
  const clientUrl = getClientUrl();

  if (req.query["openid.mode"] === "cancel") {
    res.redirect(`${clientUrl}/?steam=cancelled`);
    return;
  }
  const verifyParams = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string") {
      verifyParams.set(key, value);
    }
  }
  verifyParams.set("openid.mode", "check_authentication");

  const verifyRes = await fetch(STEAM_OPENID_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: verifyParams.toString(),
  });

  const bodyText = await verifyRes.text();
  if (!bodyText.includes("is_valid:true")) {
    res.redirect(`${clientUrl}/?steam=invalid`);
    return;
  }

  const claimedId = String(req.query["openid.claimed_id"] ?? "");
  const match = claimedId.match(
    /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/,
  );
  if (!match) {
    res.redirect(`${clientUrl}/?steam=invalid`);
    return;
  }

  const steamId = match[1];
  const existing = await User.findOne({
    steamId,
    _id: { $ne: req.userId },
  });
  if (existing) {
    res.redirect(`${clientUrl}/?steam=taken`);
    return;
  }

  await User.findByIdAndUpdate(req.userId, { steamId });
  res.redirect(`${clientUrl}/?steam=linked`);
});

router.delete("/unlink", requireAuth, async (req: AuthRequest, res) => {
  await User.findByIdAndUpdate(req.userId, { $unset: { steamId: 1 } });
  res.json({ ok: true });
});

router.post("/sync", requireAuth, async (req: AuthRequest, res) => {
  const user = await User.findById(req.userId);
  if (!user?.steamId) {
    res.status(400).json({ error: "Link your Steam account first" });
    return;
  }

  const snapshot = await syncUserSteamPlaytime(user.id, user.steamId);
  res.json({
    ok: true,
    date: snapshot.date,
    gameCount: snapshot.games.length,
    privacyRestricted: snapshot.privacyRestricted,
  });
});

router.get("/activity", requireAuth, async (req: AuthRequest, res) => {
  const friendships = await Friendship.find({
    status: "accepted",
    $or: [{ requester: req.userId }, { recipient: req.userId }],
  });

  const friendIds = friendships.map((f) =>
    String(f.requester) === req.userId
      ? String(f.recipient)
      : String(f.requester),
  );
  const squadIds = [req.userId!, ...friendIds];

  const users = await User.find({ _id: { $in: squadIds } }).select(
    "username steamId",
  );
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const snapshots = await PlaytimeSnapshot.find({
    userId: { $in: squadIds },
    date: { $gte: sevenDaysAgo },
  }).sort({ date: 1 });

  const snapshotsByUser = new Map<string, typeof snapshots>();
  for (const snap of snapshots) {
    const uid = String(snap.userId);
    const list = snapshotsByUser.get(uid) ?? [];
    list.push(snap);
    snapshotsByUser.set(uid, list);
  }

  const squad = users.map((u) => {
    if (!u.steamId) {
      return {
        userId: u.id,
        username: u.username,
        status: "unlinked" as const,
        games: [],
      };
    }

    const userSnaps = snapshotsByUser.get(u.id) ?? [];
    if (userSnaps.length === 0) {
      return {
        userId: u.id,
        username: u.username,
        status: "pending_sync" as const,
        games: [],
      };
    }

    const earliest = userSnaps[0];
    const latest = userSnaps[userSnaps.length - 1];

    if (latest.privacyRestricted) {
      return {
        userId: u.id,
        username: u.username,
        status: "private" as const,
        games: [],
      };
    }

    const earliestMap = new Map(
      earliest.games.map((g) => [g.appId, g.playtimeForever]),
    );

    const games = latest.games
      .map((g) => {
        const prev = earliestMap.get(g.appId) ?? 0;
        const weeklyMinutes = Math.max(0, g.playtimeForever - prev);
        return {
          appId: g.appId,
          name: g.name,
          weeklyMinutes,
          totalMinutes: g.playtimeForever,
        };
      })
      .sort(
        (a, b) =>
          b.weeklyMinutes - a.weeklyMinutes || b.totalMinutes - a.totalMinutes,
      )
      .slice(0, 10);

    return {
      userId: u.id,
      username: u.username,
      status: "synced" as const,
      games,
    };
  });

  res.json({ squad });
});

export default router;
