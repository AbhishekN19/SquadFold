import { PlaytimeSnapshot } from "../models/PlaytimeSnapshot.js";
import { User } from "../models/User.js";

interface SteamOwnedGame {
  appid: number;
  name?: string;
  playtime_forever?: number;
}

interface SteamOwnedGamesResponse {
  response?: {
    game_count?: number;
    games?: SteamOwnedGame[];
  };
}

export function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function syncUserSteamPlaytime(userId: string, steamId: string) {
  const apiKey = process.env.STEAM_API_KEY;
  if (!apiKey) {
    throw new Error("STEAM_API_KEY is missing in server/.env");
  }

  const url = new URL(
    "https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/",
  );
  url.searchParams.set("key", apiKey);
  url.searchParams.set("steamid", steamId);
  url.searchParams.set("include_appinfo", "true");
  url.searchParams.set("include_played_free_games", "true");
  url.searchParams.set("format", "json");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Steam API returned ${res.status}`);
  }

  const data = (await res.json()) as SteamOwnedGamesResponse;
  const response = data.response ?? {};
  const privacyRestricted = Object.keys(response).length === 0;

  const games = (response.games ?? [])
    .filter((g) => (g.playtime_forever ?? 0) > 0)
    .map((g) => ({
      appId: g.appid,
      name: g.name ?? "Unknown Game",
      playtimeForever: g.playtime_forever ?? 0,
    }));

  return PlaytimeSnapshot.findOneAndUpdate(
    { userId, date: getTodayUtc() },
    { games, privacyRestricted },
    { upsert: true, returnDocument: "after" },
  );
}

export async function syncAllLinkedUsers() {
  const users = await User.find({ steamId: { $exists: true, $ne: null } });

  for (const user of users) {
    if (!user.steamId) continue;
    try {
      await syncUserSteamPlaytime(user.id, user.steamId);
    } catch (err) {
      console.error(`Steam sync failed for ${user.username}:`, err);
    }
  }
}

export function startDailySteamSyncJob() {
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  setTimeout(() => {
    syncAllLinkedUsers().catch((err) =>
      console.error("Initial Steam sync failed:", err),
    );
  }, 5000);

  setInterval(() => {
    syncAllLinkedUsers().catch((err) =>
      console.log("Daily steam sync failed:", err),
    );
  }, ONE_DAY_MS);
}
