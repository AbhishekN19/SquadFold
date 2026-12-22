export interface SteamPlayerSummary {
  steamid: string;
  personaname: string;
  avatarmedium: string;
  avatarfull?: string;
  personastate: number; // 0 = Offline, 1 = Online, 2 = Busy, 3 = Away, etc.
  gameextrainfo?: string;
}

interface FriendListResponse {
  friendslist?: {
    friends?: { steamid: string; friend_since: number }[];
  };
}

interface PlayerSummariesResponse {
  response?: {
    players?: SteamPlayerSummary[];
  };
}

interface OwnedGamesResponse {
  response?: {
    games?: { appid: number; name?: string; playtime_forever?: number }[];
  };
}

function getApiKey(): string {
  const apiKey = process.env.STEAM_API_KEY;
  if (!apiKey) throw new Error("STEAM_API_KEY is missing in server/.env");
  return apiKey;
}

export async function fetchSteamFriendIds(
  steamId: string,
): Promise<{ ids: string[]; privateList: boolean }> {
  const url = new URL(
    "https://api.steampowered.com/ISteamUser/GetFriendList/v0001/",
  );
  url.searchParams.set("key", getApiKey());
  url.searchParams.set("steamid", steamId);
  url.searchParams.set("relationship", "friend");

  const res = await fetch(url);
  if (res.status === 401 || res.status === 403) {
    return { ids: [], privateList: true };
  }
  if (!res.ok) {
    throw new Error(`Steam GetFriendList returned ${res.status}`);
  }

  const data = (await res.json()) as FriendListResponse;
  const friends = data.friendslist?.friends;
  if (!friends) return { ids: [], privateList: true };

  return { ids: friends.map((f) => f.steamid), privateList: false };
}

export async function fetchSteamPlayerSummaries(
  steamIds: string[],
): Promise<SteamPlayerSummary[]> {
  if (steamIds.length === 0) return [];
  const apiKey = getApiKey();
  const summaries: SteamPlayerSummary[] = [];

  for (let i = 0; i < steamIds.length; i += 100) {
    const batch = steamIds.slice(i, i + 100);
    const url = new URL(
      "https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/",
    );
    url.searchParams.set("key", apiKey);
    url.searchParams.set("steamids", batch.join(","));

    const res = await fetch(url);
    if (!res.ok) continue;
    const data = (await res.json()) as PlayerSummariesResponse;
    if (data.response?.players) {
      summaries.push(...data.response.players);
    }
  }

  return summaries;
}

export async function fetchPublicSteamGames(steamId: string) {
  const url = new URL(
    "https://api.steampowered.com/IPlayerService/GetOwnedGames/v0001/",
  );
  url.searchParams.set("key", getApiKey());
  url.searchParams.set("steamid", steamId);
  url.searchParams.set("include_appinfo", "true");
  url.searchParams.set("include_played_free_games", "true");
  url.searchParams.set("format", "json");

  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as OwnedGamesResponse;
  return (data.response?.games ?? [])
    .filter((g) => (g.playtime_forever ?? 0) > 0)
    .map((g) => ({
      appId: g.appid,
      name: g.name ?? "Unknown Game",
      playtimeForever: g.playtime_forever ?? 0,
    }));
}

export function sortSteamFriendsByPriority<
  T extends {
    gameExtraInfo: string | null;
    onlineState: number;
    inSquadFold: boolean;
    personaName: string;
  },
>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const aInGame = a.gameExtraInfo ? 1 : 0;
    const bInGame = b.gameExtraInfo ? 1 : 0;
    if (aInGame !== bInGame) return bInGame - aInGame;

    const aOnline = a.onlineState > 0 ? 1 : 0;
    const bOnline = b.onlineState > 0 ? 1 : 0;
    if (aOnline !== bOnline) return bOnline - aOnline;

    if (a.inSquadFold !== b.inSquadFold) return a.inSquadFold ? -1 : 1;

    return a.personaName.localeCompare(b.personaName);
  });
}
