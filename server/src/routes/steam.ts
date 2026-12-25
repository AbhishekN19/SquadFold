import { Router } from "express";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { User } from "../models/User";
import { Friendship } from "../models/Friendship.js";
import { PlaytimeSnapshot } from "../models/PlaytimeSnapshot.js";
import {
  fetchSteamFriendIds,
  fetchSteamPlayerSummaries,
  sortSteamFriendsByPriority,
} from "../services/steamFriends.js";
import { syncUserSteamPlaytime } from "../services/steamSync.js";

const router = Router();
const STEAM_OPENID_URL = "https://steamcommunity.com/openid/login";

function getClientUrl(): string {
  const raw = process.env.CLIENT_URL || "http://localhost:5173";
  return raw.split(",")[0].trim().replace(/\/$/, "");
}

function getServerUrl(): string {
  return (process.env.SERVER_URL || getClientUrl()).replace(/\/$/, "");
}

router.get("/auth", requireAuth, (_req, res) => {
  const serverUrl = getServerUrl();
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": `${serverUrl}/api/steam/callback`,
    "openid.realm": serverUrl,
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

  let steamAvatar: string | undefined;
  try {
    const [summary] = await fetchSteamPlayerSummaries([steamId]);
    steamAvatar = summary?.avatarfull ?? summary?.avatarmedium;
  } catch {
    // Non-fatal if avatar fetch fails
  }

  await User.findByIdAndUpdate(req.userId, {
    steamId,
    ...(steamAvatar ? { steamAvatar } : {}),
  });
  res.redirect(`${clientUrl}/?steam=linked`);
});

router.delete("/unlink", requireAuth, async (req: AuthRequest, res) => {
  await User.findByIdAndUpdate(req.userId, {
    $unset: { steamId: 1, steamAvatar: 1 },
  });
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

interface SteamAchievementItem {
  apiname: string;
  achieved: number;
  unlocktime: number;
  name?: string;
  description?: string;
}

interface SteamAchievementsApiResponse {
  playerstats?: {
    success?: boolean;
    gameName?: string;
    achievements?: SteamAchievementItem[];
  };
}

router.get(
  "/achievements/:appId",
  requireAuth,
  async (req: AuthRequest, res) => {
    const appId = Number(req.params.appId);
    if (!Number.isInteger(appId) || appId <= 0) {
      res.status(400).json({ error: "Invalid appId" });
      return;
    }

    const apiKey = process.env.STEAM_API_KEY;
    if (!apiKey) {
      res.status(500).json({ error: "STEAM_API_KEY is missing" });
      return;
    }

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

    const users = await User.find({
      _id: { $in: squadIds },
      steamId: { $exists: true, $ne: null },
    }).select("username steamId");

    const results = await Promise.all(
      users.map(async (u) => {
        try {
          const url = new URL(
            "https://api.steampowered.com/ISteamUserStats/GetPlayerAchievements/v0001/",
          );
          url.searchParams.set("appid", String(appId));
          url.searchParams.set("key", apiKey);
          url.searchParams.set("steamid", u.steamId!);
          url.searchParams.set("l", "english");

          const apiRes = await fetch(url);
          if (!apiRes.ok) {
            return {
              userId: u.id,
              username: u.username,
              available: false,
              unlockedCount: 0,
              totalCount: 0,
              percent: 0,
              recentUnlocked: [],
            };
          }

          const data = (await apiRes.json()) as SteamAchievementsApiResponse;
          const list = data.playerstats?.achievements;
          if (!data.playerstats?.success || !list || list.length === 0) {
            return {
              userId: u.id,
              username: u.username,
              available: false,
              unlockedCount: 0,
              totalCount: 0,
              percent: 0,
              recentUnlocked: [],
            };
          }

          const unlocked = list.filter((a) => a.achieved === 1);
          const recentUnlocked = [...unlocked]
            .sort((a, b) => b.unlocktime - a.unlocktime)
            .slice(0, 4)
            .map((a) => ({
              apiName: a.apiname,
              name: a.name || a.apiname,
              description: a.description || "",
              unlockTime: a.unlocktime,
            }));

          return {
            userId: u.id,
            username: u.username,
            available: true,
            unlockedCount: unlocked.length,
            totalCount: list.length,
            percent: Math.round((unlocked.length / list.length) * 100),
            recentUnlocked,
          };
        } catch {
          return {
            userId: u.id,
            username: u.username,
            available: false,
            unlockedCount: 0,
            totalCount: 0,
            percent: 0,
            recentUnlocked: [],
          };
        }
      }),
    );

    results.sort((a, b) => b.unlockedCount - a.unlockedCount);
    res.json({ appId, squad: results });
  },
);

router.get("/friends", requireAuth, async (req: AuthRequest, res) => {
  const user = await User.findById(req.userId).select("steamId").lean();
  if (!user?.steamId) {
    res.status(400).json({ error: "Link your Steam account first" });
    return;
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 8));

  const { ids, privateList } = await fetchSteamFriendIds(user.steamId);
  if (privateList) {
    res.json({
      friends: [],
      page: 1,
      limit,
      total: 0,
      totalPages: 1,
      privacyRestricted: true,
    });
    return;
  }

  const [summaries, squadUsers] = await Promise.all([
    fetchSteamPlayerSummaries(ids),
    User.find({ steamId: { $in: ids } })
      .select("username steamId")
      .lean(),
  ]);

  const squadBySteamId = new Map<string, string>();
  for (const su of squadUsers) {
    if (su.steamId) squadBySteamId.set(su.steamId, su.username);
  }

  const enriched = summaries.map((s) => {
    const squadFoldUsername = squadBySteamId.get(s.steamid) ?? null;
    return {
      steamId: s.steamid,
      personaName: s.personaname,
      avatar: s.avatarmedium,
      onlineState: s.personastate,
      gameExtraInfo: s.gameextrainfo ?? null,
      inSquadFold: Boolean(squadFoldUsername),
      squadFoldUsername,
    };
  });

  const sorted = sortSteamFriendsByPriority(enriched);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  res.json({
    friends: sorted.slice(start, start + limit),
    page: safePage,
    limit,
    total,
    totalPages,
    privacyRestricted: false,
  });
});

interface OwnedSteamGameRaw {
  appid: number;
  name?: string;
  playtime_forever?: number;
  playtime_2weeks?: number;
}

router.get("/recommend", requireAuth, async (req: AuthRequest, res) => {
  const user = await User.findById(req.userId).lean();
  if (!user?.steamId) {
    res.status(400).json({ error: "Link your Steam account first" });
    return;
  }

  const apiKey = process.env.STEAM_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "STEAM_API_KEY is not configured" });
    return;
  }

  const mode = req.query.mode === "revisit" ? "revisit" : "unplayed";
  const maxHours = Math.max(0, Number(req.query.maxHours ?? 0) || 0);
  const minHours = Math.max(0, Number(req.query.minHours ?? 5) || 0);
  const excludeRaw = String(req.query.excludeAppIds ?? "");
  const excluded = new Set(
    excludeRaw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0),
  );

  try {
    const url = new URL(
      "https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/",
    );
    url.searchParams.set("key", apiKey);
    url.searchParams.set("steamid", user.steamId);
    url.searchParams.set("include_appinfo", "true");
    url.searchParams.set("include_played_free_games", "true");
    url.searchParams.set("format", "json");

    const steamRes = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!steamRes.ok) {
      res.status(502).json({ error: `Steam API returned ${steamRes.status}` });
      return;
    }

    const data = (await steamRes.json()) as {
      response?: { game_count?: number; games?: OwnedSteamGameRaw[] };
    };
    const response = data.response ?? {};
    const privacyRestricted = Object.keys(response).length === 0;

    if (privacyRestricted) {
      res.json({
        mode,
        privacyRestricted: true,
        totalLibraryCount: 0,
        matchingCount: 0,
        recommendations: [],
      });
      return;
    }

    const allGames = response.games ?? [];
    let filtered: OwnedSteamGameRaw[] = [];

    if (mode === "unplayed") {
      const maxMinutes = maxHours * 60;
      filtered = allGames.filter(
        (g) => (g.playtime_forever ?? 0) <= maxMinutes,
      );
    } else {
      const minMinutes = minHours * 60;
      const eligible = allGames.filter(
        (g) => (g.playtime_forever ?? 0) >= minMinutes,
      );
      const dormant = eligible.filter((g) => (g.playtime_2weeks ?? 0) === 0);
      filtered = dormant.length > 0 ? dormant : eligible;
    }

    if (filtered.length === 0) {
      res.json({
        mode,
        privacyRestricted: false,
        totalLibraryCount: allGames.length,
        matchingCount: 0,
        recommendations: [],
      });
      return;
    }

    let pool = filtered.filter((g) => !excluded.has(g.appid));
    if (pool.length === 0) {
      pool = filtered;
    }

    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 4);

    let primaryDetails: {
      genres: string[];
      shortDescription: string | null;
      metacritic: number | null;
    } = { genres: [], shortDescription: null, metacritic: null };

    const primary = shuffled[0];
    if (primary) {
      try {
        const detailsRes = await fetch(
          `https://store.steampowered.com/api/appdetails?appids=${primary.appid}&l=en`,
          { signal: AbortSignal.timeout(4000) },
        );
        if (detailsRes.ok) {
          const detailsJson = (await detailsRes.json()) as Record<
            string,
            {
              success?: boolean;
              data?: {
                short_description?: string;
                genres?: { description?: string }[];
                metacritic?: { score?: number };
              };
            }
          >;
          const info = detailsJson[String(primary.appid)];
          if (info?.success && info.data) {
            primaryDetails = {
              genres: (info.data.genres ?? [])
                .map((g) => g.description)
                .filter((x): x is string => Boolean(x))
                .slice(0, 4),
              shortDescription: info.data.short_description ?? null,
              metacritic: info.data.metacritic?.score ?? null,
            };
          }
        }
      } catch {
        // Store enrichment is optional
      }
    }

    const recommendations = shuffled.map((g, index) => ({
      appId: g.appid,
      name: g.name ?? `App ${g.appid}`,
      playtimeMinutes: g.playtime_forever ?? 0,
      playtime2WeeksMinutes: g.playtime_2weeks ?? 0,
      headerImage: `https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/header.jpg`,
      storeUrl: `https://store.steampowered.com/app/${g.appid}`,
      genres: index === 0 ? primaryDetails.genres : [],
      shortDescription: index === 0 ? primaryDetails.shortDescription : null,
      metacritic: index === 0 ? primaryDetails.metacritic : null,
    }));

    res.json({
      mode,
      privacyRestricted: false,
      totalLibraryCount: allGames.length,
      matchingCount: filtered.length,
      recommendations,
    });
  } catch (err) {
    console.error("Steam recommend failed:", err);
    res.status(500).json({ error: "Failed to recommend a game from Steam" });
  }
});

export default router;
