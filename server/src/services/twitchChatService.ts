import type { Response } from "express";
import tmi from "tmi.js";
import { PlaytimeSnapshot } from "../models/PlaytimeSnapshot.js";
import { ChatterScore } from "../models/ChatterScore.js";

export type TwitchGameType = "tug_of_war" | "higher_lower" | "word_scramble";

interface ChatMessageItem {
  username: string;
  message: string;
  at: number;
}

interface HigherLowerGameItem {
  appId: number;
  name: string;
  value: number;
  label: string;
}

export type ActiveTwitchGame =
  | {
      type: "tug_of_war";
      status: "running" | "finished";
      phase: "team_select" | "playing" | "finished";
      paused: boolean;
      secondsLeft: number;
      leftCategory: string;
      rightCategory: string;
      leftTeamCount: number;
      rightTeamCount: number;
      leftScore: number;
      rightScore: number;
      leftWords: string[];
      rightWords: string[];
      position: number;
      winner: "LEFT" | "RIGHT" | "DRAW" | null;
    }
  | {
      type: "higher_lower";
      status: "running" | "finished";
      phase: "picking" | "revealed" | "match_over";
      turn: number;
      maxTurns: number;
      streamerScore: number;
      chatScore: number;
      gameA: HigherLowerGameItem;
      gameB: HigherLowerGameItem;
      higherVotes: number;
      lowerVotes: number;
      streamerPick: "higher" | "lower" | null;
      streamerCorrect: boolean | null;
      actualAnswer: "higher" | "lower" | null;
      correctChatters: string[];
      wrongChatters: string[];
    }
  | {
      type: "word_scramble";
      status: "running" | "finished";
      secondsLeft: number;
      scrambled: string;
      hint: string;
      answer: string | null;
      winner: string | null;
    };

interface InternalGameExtras {
  voters?: Map<string, "higher" | "lower">;
  secretAnswer?: string;
  teams?: Map<string, "left" | "right">;
  usedWords?: Set<string>;
  leftValidWords?: Set<string>;
  rightValidWords?: Set<string>;
  leftTopic?: string;
  rightTopic?: string;
  usedAppIds?: Set<number>;
}

interface StreamRoom {
  userId: string;
  channel: string;
  connected: boolean;
  client: tmi.Client;
  subscribers: Set<Response>;
  recentChat: ChatMessageItem[];
  mvpScores: Record<string, number>;
  usedHigherLowerAppIds: Set<number>;
  game: (ActiveTwitchGame & InternalGameExtras) | null;
  lifetimeLeaderboard: { username: string; points: number }[];
  timer?: NodeJS.Timeout;
}

const rooms = new Map<string, StreamRoom>();

const TUG_CATEGORIES = [
  { name: "Animals", topic: "animals" },
  { name: "Fruits", topic: "fruit" },
  { name: "Countries", topic: "countries" },
  { name: "Sports", topic: "sports" },
  { name: "Space", topic: "space" },
  { name: "Music", topic: "music" },
  { name: "Food", topic: "food" },
  { name: "Colors", topic: "colors" },
  { name: "Vehicles", topic: "vehicles" },
  { name: "Weather", topic: "weather" },
  { name: "Clothing", topic: "clothing" },
  { name: "Drinks", topic: "drinks" },
];

async function fetchCategoryWords(topic: string): Promise<Set<string>> {
  const words = new Set<string>();
  try {
    const [topicRes, mlRes, spcRes] = await Promise.all([
      fetch(`https://api.datamuse.com/words?topics=${topic}&max=1000`),
      fetch(`https://api.datamuse.com/words?ml=${topic}&max=500`),
      fetch(`https://api.datamuse.com/words?rel_spc=${topic}&max=500`),
    ]);

    for (const res of [topicRes, mlRes, spcRes]) {
      if (!res.ok) continue;
      const items = (await res.json()) as { word?: string }[];
      for (const item of items) {
        const clean = (item.word ?? "").toLowerCase().trim();
        if (/^[a-z]{2,25}$/.test(clean)) {
          words.add(clean);
        }
      }
    }
  } catch (err) {
    console.warn(`Datamuse fetch failed for topic "${topic}":`, err);
  }
  return words;
}

async function verifyWordOnline(word: string, topic: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://api.datamuse.com/words?sp=${encodeURIComponent(word)}&topics=${encodeURIComponent(topic)}&max=5`,
    );
    if (!res.ok) return false;
    const items = (await res.json()) as { word?: string }[];
    return items.some((item) => item.word?.toLowerCase() === word);
  } catch {
    return false;
  }
}

const FALLBACK_SCRAMBLE_WORDS = [
  "WARFRAME",
  "VALORANT",
  "MINECRAFT",
  "PORTAL",
  "OVERWATCH",
  "CYBERPUNK",
  "TERRARIA",
  "ELDEN RING",
  "HOLLOW KNIGHT",
  "ROCKET LEAGUE",
  "STARDEW VALLEY",
  "GOD OF WAR",
];

const ALL_TIME_PEAK_GAMES: HigherLowerGameItem[] = [
  {
    appId: 578080,
    name: "PUBG: BATTLEGROUNDS",
    value: 3257248,
    label: "all-time peak players",
  },
  {
    appId: 2358720,
    name: "Black Myth: Wukong",
    value: 2415714,
    label: "all-time peak players",
  },
  {
    appId: 1623730,
    name: "Palworld",
    value: 2101867,
    label: "all-time peak players",
  },
  {
    appId: 730,
    name: "Counter-Strike 2",
    value: 1818773,
    label: "all-time peak players",
  },
  {
    appId: 2246340,
    name: "Monster Hunter Wilds",
    value: 1384608,
    label: "all-time peak players",
  },
  {
    appId: 1599340,
    name: "Lost Ark",
    value: 1325305,
    label: "all-time peak players",
  },
  {
    appId: 570,
    name: "Dota 2",
    value: 1295114,
    label: "all-time peak players",
  },
  {
    appId: 1091500,
    name: "Cyberpunk 2077",
    value: 1054388,
    label: "all-time peak players",
  },
  {
    appId: 1245620,
    name: "Elden Ring",
    value: 953426,
    label: "all-time peak players",
  },
  {
    appId: 1063730,
    name: "New World: Aeternum",
    value: 913634,
    label: "all-time peak players",
  },
  {
    appId: 990080,
    name: "Hogwarts Legacy",
    value: 879308,
    label: "all-time peak players",
  },
  {
    appId: 1086940,
    name: "Baldur's Gate 3",
    value: 875343,
    label: "all-time peak players",
  },
  {
    appId: 1568590,
    name: "Goose Goose Duck",
    value: 702845,
    label: "all-time peak players",
  },
  {
    appId: 1172470,
    name: "Apex Legends",
    value: 624473,
    label: "all-time peak players",
  },
  {
    appId: 892970,
    name: "Valheim",
    value: 502387,
    label: "all-time peak players",
  },
  {
    appId: 105600,
    name: "Terraria",
    value: 489886,
    label: "all-time peak players",
  },
  {
    appId: 377160,
    name: "Fallout 4",
    value: 472962,
    label: "all-time peak players",
  },
  {
    appId: 553850,
    name: "HELLDIVERS 2",
    value: 458709,
    label: "all-time peak players",
  },
  {
    appId: 945360,
    name: "Among Us",
    value: 447476,
    label: "all-time peak players",
  },
  {
    appId: 271590,
    name: "Grand Theft Auto V",
    value: 364548,
    label: "all-time peak players",
  },
  {
    appId: 582010,
    name: "Monster Hunter: World",
    value: 334684,
    label: "all-time peak players",
  },
  {
    appId: 1085660,
    name: "Destiny 2",
    value: 316750,
    label: "all-time peak players",
  },
  {
    appId: 440,
    name: "Team Fortress 2",
    value: 253997,
    label: "all-time peak players",
  },
  {
    appId: 252490,
    name: "Rust",
    value: 245243,
    label: "all-time peak players",
  },
  {
    appId: 413150,
    name: "Stardew Valley",
    value: 236614,
    label: "all-time peak players",
  },
  {
    appId: 238960,
    name: "Path of Exile",
    value: 229337,
    label: "all-time peak players",
  },
  {
    appId: 359550,
    name: "Tom Clancy's Rainbow Six Siege",
    value: 201933,
    label: "all-time peak players",
  },
  {
    appId: 230410,
    name: "Warframe",
    value: 189837,
    label: "all-time peak players",
  },
  {
    appId: 252950,
    name: "Rocket League",
    value: 147632,
    label: "all-time peak players",
  },
  {
    appId: 367520,
    name: "Hollow Knight",
    value: 72916,
    label: "all-time peak players",
  },
  {
    appId: 1145360,
    name: "Hades",
    value: 54240,
    label: "all-time peak players",
  },
];

let cachedFeaturedApps: {
  apps: { appId: number; name: string }[];
  expiresAt: number;
} | null = null;

async function fetchFeaturedSteamApps(): Promise<
  { appId: number; name: string }[]
> {
  if (cachedFeaturedApps && cachedFeaturedApps.expiresAt > Date.now()) {
    return cachedFeaturedApps.apps;
  }

  try {
    const res = await fetch(
      "https://store.steampowered.com/api/featuredcategories/?cc=us&l=en",
    );
    if (!res.ok) return [];

    const data = (await res.json()) as Record<
      string,
      { items?: { id?: number; name?: string }[] }
    >;

    const byId = new Map<number, string>();
    for (const key of [
      "top_sellers",
      "new_releases",
      "specials",
      "coming_soon",
    ]) {
      for (const item of data[key]?.items ?? []) {
        if (item.id && item.name) {
          byId.set(item.id, item.name.replace(/[™®©]/g, "").trim());
        }
      }
    }

    const apps = [...byId.entries()].map(([appId, name]) => ({ appId, name }));
    if (apps.length > 0) {
      cachedFeaturedApps = {
        apps,
        expiresAt: Date.now() + 6 * 60 * 60 * 1000,
      };
    }
    return apps;
  } catch {
    return [];
  }
}

const HL_CACHE_TTL_MS = 15 * 60 * 1000;

let cachedLiveHigherLowerPool: {
  games: HigherLowerGameItem[];
  expiresAt: number;
} | null = null;

async function fetchLiveSteamPlayerCount(
  appId: number,
): Promise<number | null> {
  try {
    const res = await fetch(
      `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appId}`,
      { signal: AbortSignal.timeout(3500) },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      response?: { result?: number; player_count?: number };
    };
    if (
      data.response?.result === 1 &&
      typeof data.response.player_count === "number" &&
      data.response.player_count > 0
    ) {
      return data.response.player_count;
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchMoreSteamCandidates(): Promise<
  { appId: number; name: string }[]
> {
  const byId = new Map<number, string>();

  const featured = await fetchFeaturedSteamApps();
  for (const app of featured) {
    byId.set(app.appId, app.name);
  }

  for (const seed of ALL_TIME_PEAK_GAMES) {
    if (!byId.has(seed.appId)) {
      byId.set(seed.appId, seed.name);
    }
  }

  await Promise.allSettled([
    (async () => {
      const res = await fetch(
        "https://store.steampowered.com/api/featured/?cc=us&l=en",
        { signal: AbortSignal.timeout(4000) },
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        featured_win?: { id?: number; name?: string }[];
        large_capsules?: { id?: number; name?: string }[];
      };
      for (const item of [
        ...(data.featured_win ?? []),
        ...(data.large_capsules ?? []),
      ]) {
        if (item.id && item.name && !byId.has(item.id)) {
          byId.set(item.id, item.name.replace(/[™®©]/g, "").trim());
        }
      }
    })(),
    (async () => {
      const res = await fetch(
        "https://steamspy.com/api.php?request=top100in2weeks",
        { signal: AbortSignal.timeout(4500) },
      );
      if (!res.ok) return;
      const data = (await res.json()) as Record<
        string,
        { appid?: number; name?: string }
      >;
      for (const entry of Object.values(data)) {
        if (entry?.appid && entry?.name && !byId.has(entry.appid)) {
          byId.set(entry.appid, entry.name.replace(/[™®©]/g, "").trim());
        }
      }
    })(),
  ]);

  return [...byId.entries()].map(([appId, name]) => ({ appId, name }));
}

async function getLiveHigherLowerPool(): Promise<HigherLowerGameItem[]> {
  if (
    cachedLiveHigherLowerPool &&
    cachedLiveHigherLowerPool.expiresAt > Date.now()
  ) {
    return cachedLiveHigherLowerPool.games;
  }

  const candidates = await fetchMoreSteamCandidates();
  const shuffled = [...candidates].sort(() => Math.random() - 0.5).slice(0, 90);

  const liveGames: HigherLowerGameItem[] = [];
  const BATCH_SIZE = 15;
  for (let i = 0; i < shuffled.length; i += BATCH_SIZE) {
    const batch = shuffled.slice(i, i + BATCH_SIZE);
    const counts = await Promise.all(
      batch.map((c) => fetchLiveSteamPlayerCount(c.appId)),
    );
    batch.forEach((c, idx) => {
      const count = counts[idx];
      if (count !== null && count > 0) {
        liveGames.push({
          appId: c.appId,
          name: c.name,
          value: count,
          label: "live Steam players",
        });
      }
    });
  }

  if (liveGames.length >= 10) {
    cachedLiveHigherLowerPool = {
      games: liveGames,
      expiresAt: Date.now() + HL_CACHE_TTL_MS,
    };
    return liveGames;
  }

  return ALL_TIME_PEAK_GAMES;
}

async function pickLiveHigherLowerGame(
  sessionUsedIds: Set<number>,
  currentMatchIds: Set<number>,
): Promise<HigherLowerGameItem> {
  const pool = await getLiveHigherLowerPool();
  let available = pool.filter(
    (g) => !sessionUsedIds.has(g.appId) && !currentMatchIds.has(g.appId),
  );

  if (available.length === 0) {
    sessionUsedIds.clear();
    available = pool.filter((g) => !currentMatchIds.has(g.appId));
  }

  const picked = available[Math.floor(Math.random() * available.length)];
  sessionUsedIds.add(picked.appId);
  currentMatchIds.add(picked.appId);
  return picked;
}

async function pickScrambleWord(userId: string): Promise<string> {
  const [featuredApps, snap] = await Promise.all([
    fetchFeaturedSteamApps(),
    PlaytimeSnapshot.findOne({ userId, privacyRestricted: false })
      .sort({ date: -1 })
      .lean(),
  ]);

  const steamTitles = featuredApps
    .map((a) => a.name.toUpperCase())
    .filter((name) => /^[A-Z0-9 ]{4,20}$/.test(name));

  const userTitles = (snap?.games ?? [])
    .slice(0, 25)
    .map((g) => g.name.replace(/[™®©]/g, "").trim().toUpperCase())
    .filter((name) => /^[A-Z0-9 ]{4,20}$/.test(name));

  const pool = [...new Set([...steamTitles, ...userTitles])];
  const finalPool = pool.length > 0 ? pool : FALLBACK_SCRAMBLE_WORDS;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}

function serializeRoom(room: StreamRoom | undefined) {
  if (!room) {
    return {
      connected: false,
      channel: null,
      recentChat: [],
      mvpLeaderboard: [],
      lifetimeLeaderboard: [],
      game: null,
    };
  }

  let publicGame: ActiveTwitchGame | null = null;
  if (room.game) {
    if (room.game.type === "word_scramble") {
      publicGame = {
        type: room.game.type,
        status: room.game.status,
        secondsLeft: room.game.secondsLeft,
        scrambled: room.game.scrambled,
        hint: room.game.hint,
        answer:
          room.game.status === "finished"
            ? (room.game.secretAnswer ?? null)
            : null,
        winner: room.game.winner,
      };
    } else if (room.game.type === "higher_lower") {
      const revealed = room.game.phase !== "picking";
      publicGame = {
        type: room.game.type,
        status: room.game.status,
        phase: room.game.phase,
        turn: room.game.turn,
        maxTurns: room.game.maxTurns,
        streamerScore: room.game.streamerScore,
        chatScore: room.game.chatScore,
        gameA: room.game.gameA,
        gameB: revealed ? room.game.gameB : { ...room.game.gameB, value: -1 },
        higherVotes: room.game.higherVotes,
        lowerVotes: room.game.lowerVotes,
        streamerPick: room.game.streamerPick,
        streamerCorrect: room.game.streamerCorrect,
        actualAnswer: room.game.actualAnswer,
        correctChatters: room.game.correctChatters,
        wrongChatters: room.game.wrongChatters,
      };
    } else {
      publicGame = {
        type: room.game.type,
        status: room.game.status,
        phase: room.game.phase,
        paused: room.game.paused,
        secondsLeft: room.game.secondsLeft,
        leftCategory:
          room.game.phase === "team_select" ? "???" : room.game.leftCategory,
        rightCategory:
          room.game.phase === "team_select" ? "???" : room.game.rightCategory,
        leftTeamCount: room.game.leftTeamCount,
        rightTeamCount: room.game.rightTeamCount,
        leftScore: room.game.leftScore,
        rightScore: room.game.rightScore,
        leftWords: room.game.leftWords,
        rightWords: room.game.rightWords,
        position: room.game.position,
        winner: room.game.winner,
      };
    }
  }

  const mvpLeaderboard = Object.entries(room.mvpScores)
    .map(([username, points]) => ({ username, points }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 8);

  return {
    connected: room.connected,
    channel: room.channel,
    recentChat: room.recentChat,
    mvpLeaderboard,
    lifetimeLeaderboard: room.lifetimeLeaderboard,
    game: publicGame,
  };
}

function broadcast(room: StreamRoom) {
  const payload = `data: ${JSON.stringify(serializeRoom(room))}\n\n`;
  for (const res of room.subscribers) {
    res.write(payload);
  }
}

function stopTimer(room: StreamRoom) {
  if (room.timer) {
    clearInterval(room.timer);
    room.timer = undefined;
  }
}

function scrambleWord(word: string): string {
  return word
    .split(" ")
    .map((part) => {
      const chars = part.split("");
      for (let i = chars.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [chars[i], chars[j]] = [chars[j], chars[i]];
      }
      return chars.join("");
    })
    .join(" ");
}

function buildHint(word: string, revealedCount: number): string {
  let shown = 0;
  return word
    .split("")
    .map((ch) => {
      if (ch === " ") return "  ";
      if (shown < revealedCount) {
        shown++;
        return ch;
      }
      return "_";
    })
    .join(" ");
}

function resolveHigherLowerTurn(room: StreamRoom, choice: "higher" | "lower") {
  const g = room.game;
  if (!g || g.type !== "higher_lower" || g.phase !== "picking") return;

  const actual: "higher" | "lower" =
    g.gameB.value >= g.gameA.value ? "higher" : "lower";

  g.streamerPick = choice;
  g.actualAnswer = actual;
  g.streamerCorrect = choice === actual;
  if (g.streamerCorrect) {
    g.streamerScore++;
  }

  const correctChatters: string[] = [];
  const wrongChatters: string[] = [];
  for (const [chatter, vote] of g.voters?.entries() ?? []) {
    if (vote === actual) {
      correctChatters.push(chatter);
      void awardChatterPoints(room, chatter, 25);
    } else {
      wrongChatters.push(chatter);
    }
  }

  g.correctChatters = correctChatters;
  g.wrongChatters = wrongChatters;

  const majorityVote =
    g.higherVotes > g.lowerVotes
      ? "higher"
      : g.lowerVotes > g.higherVotes
        ? "lower"
        : null;
  if (majorityVote === actual) {
    g.chatScore++;
  }

  if (g.turn >= g.maxTurns) {
    g.phase = "match_over";
    g.status = "finished";
  } else {
    g.phase = "revealed";
  }
}

function handleChatMessage(
  room: StreamRoom,
  username: string,
  rawText: string,
  isBroadcaster: boolean,
) {
  const text = rawText.trim();
  room.recentChat = [
    { username, message: text, at: Date.now() },
    ...room.recentChat,
  ].slice(0, 12);

  const game = room.game;
  if (!game || game.status !== "running") {
    broadcast(room);
    return;
  }

  const lower = text.toLowerCase();

  if (game.type === "tug_of_war") {
    if (game.phase === "team_select" && game.teams) {
      if (lower === "!left" || lower === "!right") {
        game.teams.set(username, lower === "!left" ? "left" : "right");
        let leftC = 0;
        let rightC = 0;
        for (const t of game.teams.values()) {
          if (t === "left") leftC++;
          else rightC++;
        }
        game.leftTeamCount = leftC;
        game.rightTeamCount = rightC;
      }
    } else if (
      game.phase === "playing" &&
      game.teams &&
      game.usedWords &&
      game.leftValidWords &&
      game.rightValidWords
    ) {
      const team = game.teams.get(username);
      if (team && /^[a-z]{2,25}$/.test(lower) && !game.usedWords.has(lower)) {
        const validSet =
          team === "left" ? game.leftValidWords : game.rightValidWords;
        const topic = team === "left" ? game.leftTopic : game.rightTopic;

        const scoreWord = () => {
          if (game.usedWords?.has(lower) || game.phase !== "playing") return;
          game.usedWords?.add(lower);
          if (team === "left") {
            game.leftScore++;
            game.leftWords = [lower, ...game.leftWords].slice(0, 12);
          } else {
            game.rightScore++;
            game.rightWords = [lower, ...game.rightWords].slice(0, 12);
          }
          game.position = Math.max(
            -100,
            Math.min(100, (game.rightScore - game.leftScore) * 10),
          );
          void awardChatterPoints(room, username, 10);
        };

        if (validSet.has(lower)) {
          scoreWord();
        } else if (topic) {
          void verifyWordOnline(lower, topic).then((ok) => {
            if (ok) {
              validSet.add(lower);
              scoreWord();
              broadcast(room);
            }
          });
        }
      }
    }
  } else if (
    game.type === "higher_lower" &&
    game.phase === "picking" &&
    game.voters
  ) {
    if (text === "!higher" || text === "!lower") {
      const choice = text === "!higher" ? "higher" : "lower";
      if (isBroadcaster) {
        resolveHigherLowerTurn(room, choice);
      } else if (!game.voters.has(username)) {
        game.voters.set(username, choice);
        let h = 0;
        let l = 0;
        for (const v of game.voters.values()) {
          if (v === "higher") h++;
          else l++;
        }
        game.higherVotes = h;
        game.lowerVotes = l;
      }
    }
  } else if (game.type === "word_scramble" && game.secretAnswer) {
    if (lower === game.secretAnswer.toLowerCase()) {
      game.status = "finished";
      game.winner = username;
      void awardChatterPoints(room, username, 100);
      stopTimer(room);
    }
  }

  broadcast(room);
}

export function getRoomSnapshot(userId: string) {
  return serializeRoom(rooms.get(userId));
}

export function subscribeToRoom(userId: string, res: Response) {
  const room = rooms.get(userId);
  if (room) {
    room.subscribers.add(res);
  }
  res.write(`data: ${JSON.stringify(serializeRoom(room))}\n\n`);

  return () => {
    rooms.get(userId)?.subscribers.delete(res);
  };
}

export async function connectTwitchChannel(userId: string, rawChannel: string) {
  const channel = rawChannel.trim().toLowerCase().replace(/^#/, "");
  if (!channel) throw new Error("Channel name is required");

  await disconnectTwitchChannel(userId);

  const client = new tmi.Client({
    channels: [channel],
  });

  const room: StreamRoom = {
    userId,
    channel,
    connected: false,
    client,
    subscribers: new Set(),
    recentChat: [],
    mvpScores: {},
    usedHigherLowerAppIds: new Set(),
    lifetimeLeaderboard: await getChannelLifetimeLeaderboard(channel),
    game: null,
  };

  client.on("message", (_chan, tags, message, self) => {
    if (self) return;
    const displayName = tags["display-name"] || tags.username || "Chatter";
    const isBroadcaster =
      tags.badges?.broadcaster === "1" ||
      tags.username?.toLowerCase() === room.channel;
    handleChatMessage(room, displayName, message, isBroadcaster);
  });

  rooms.set(userId, room);
  await client.connect();
  room.connected = true;
  broadcast(room);
  return serializeRoom(room);
}
export async function getChannelLifetimeLeaderboard(channel: string) {
  const docs = await ChatterScore.find({ channel: channel.toLowerCase() })
    .sort({ points: -1 })
    .limit(10)
    .lean();
  return docs.map((d) => ({
    username: d.chatterUsername,
    points: d.points,
  }));
}

async function awardChatterPoints(
  room: StreamRoom,
  username: string,
  delta: number,
) {
  room.mvpScores[username] = (room.mvpScores[username] ?? 0) + delta;
  try {
    await ChatterScore.findOneAndUpdate(
      { channel: room.channel, chatterUsername: username },
      { $inc: { points: delta } },
      { upsert: true, returnDocument: "after" },
    );
    room.lifetimeLeaderboard = await getChannelLifetimeLeaderboard(
      room.channel,
    );
    broadcast(room);
  } catch (err) {
    console.error("Failed to persist chatter points:", err);
  }
}
export async function disconnectTwitchChannel(userId: string) {
  const existing = rooms.get(userId);
  if (!existing) return;

  stopTimer(existing);
  try {
    await existing.client.disconnect();
  } catch {
    // Ignore disconnect errors
  }
  existing.connected = false;
  broadcast(existing);
  rooms.delete(userId);
}

export async function startTwitchGame(
  userId: string,
  gameType: TwitchGameType,
) {
  const room = rooms.get(userId);
  if (!room || !room.connected) {
    throw new Error("Connect a Twitch channel first");
  }

  stopTimer(room);

  if (gameType === "tug_of_war") {
    const idx1 = Math.floor(Math.random() * TUG_CATEGORIES.length);
    let idx2 = Math.floor(Math.random() * TUG_CATEGORIES.length);
    while (idx2 === idx1) {
      idx2 = Math.floor(Math.random() * TUG_CATEGORIES.length);
    }

    const cat1 = TUG_CATEGORIES[idx1];
    const cat2 = TUG_CATEGORIES[idx2];

    const [leftValidWords, rightValidWords] = await Promise.all([
      fetchCategoryWords(cat1.topic),
      fetchCategoryWords(cat2.topic),
    ]);

    room.game = {
      type: "tug_of_war",
      status: "running",
      phase: "team_select",
      paused: false,
      secondsLeft: 15,
      leftCategory: cat1.name,
      rightCategory: cat2.name,
      leftTeamCount: 0,
      rightTeamCount: 0,
      leftScore: 0,
      rightScore: 0,
      leftWords: [],
      rightWords: [],
      position: 0,
      winner: null,
      teams: new Map(),
      usedWords: new Set(),
      leftValidWords,
      rightValidWords,
      leftTopic: cat1.topic,
      rightTopic: cat2.topic,
    };

    room.timer = setInterval(() => {
      const g = room.game;
      if (!g || g.type !== "tug_of_war" || g.status !== "running" || g.paused) {
        return;
      }
      g.secondsLeft--;
      if (g.secondsLeft <= 0) {
        if (g.phase === "team_select") {
          g.phase = "playing";
          g.secondsLeft = 45;
        } else {
          g.phase = "finished";
          g.status = "finished";
          g.winner =
            g.leftScore > g.rightScore
              ? "LEFT"
              : g.rightScore > g.leftScore
                ? "RIGHT"
                : "DRAW";
          stopTimer(room);
        }
      }
      broadcast(room);
    }, 1000);
  } else if (gameType === "higher_lower") {
    const usedAppIds = new Set<number>();
    const [gameA, gameB] = await Promise.all([
      pickLiveHigherLowerGame(room.usedHigherLowerAppIds, usedAppIds),
      pickLiveHigherLowerGame(room.usedHigherLowerAppIds, usedAppIds),
    ]);
    if (gameA.appId === gameB.appId) {
      const replacement = await pickLiveHigherLowerGame(
        room.usedHigherLowerAppIds,
        usedAppIds,
      );
      gameB.appId = replacement.appId;
      gameB.name = replacement.name;
      gameB.value = replacement.value;
      gameB.label = replacement.label;
    }

    room.game = {
      type: "higher_lower",
      status: "running",
      phase: "picking",
      turn: 1,
      maxTurns: 5,
      streamerScore: 0,
      chatScore: 0,
      gameA,
      gameB,
      higherVotes: 0,
      lowerVotes: 0,
      streamerPick: null,
      streamerCorrect: null,
      actualAnswer: null,
      correctChatters: [],
      wrongChatters: [],
      voters: new Map(),
      usedAppIds,
    };
  } else if (gameType === "word_scramble") {
    const word = await pickScrambleWord(userId);
    let revealed = 1;

    room.game = {
      type: "word_scramble",
      status: "running",
      secondsLeft: 30,
      scrambled: scrambleWord(word),
      hint: buildHint(word, revealed),
      answer: null,
      secretAnswer: word,
      winner: null,
    };

    room.timer = setInterval(() => {
      const g = room.game;
      if (!g || g.type !== "word_scramble" || g.status !== "running") return;
      g.secondsLeft--;
      if (g.secondsLeft > 0 && g.secondsLeft % 8 === 0) {
        revealed++;
        g.hint = buildHint(word, revealed);
      }
      if (g.secondsLeft <= 0) {
        g.status = "finished";
        stopTimer(room);
      }
      broadcast(room);
    }, 1000);
  }

  broadcast(room);
  return serializeRoom(room);
}

export function pickHigherLower(userId: string, choice: "higher" | "lower") {
  const room = rooms.get(userId);
  if (!room || !room.game || room.game.type !== "higher_lower") {
    throw new Error("No active Higher or Lower game");
  }
  if (room.game.phase !== "picking") {
    throw new Error("Turn already revealed");
  }
  resolveHigherLowerTurn(room, choice);
  broadcast(room);
  return serializeRoom(room);
}

export async function nextHigherLowerTurn(userId: string) {
  const room = rooms.get(userId);
  if (!room || !room.game || room.game.type !== "higher_lower") {
    throw new Error("No active Higher or Lower game");
  }
  const g = room.game;
  if (g.phase !== "revealed" || g.turn >= g.maxTurns) {
    throw new Error("Cannot advance turn");
  }

  const used = g.usedAppIds ?? new Set<number>([g.gameA.appId, g.gameB.appId]);
  const nextGameB = await pickLiveHigherLowerGame(
    room.usedHigherLowerAppIds,
    used,
  );

  g.gameA = g.gameB;
  g.gameB = nextGameB;
  g.turn += 1;
  g.phase = "picking";
  g.higherVotes = 0;
  g.lowerVotes = 0;
  g.streamerPick = null;
  g.streamerCorrect = null;
  g.actualAnswer = null;
  g.correctChatters = [];
  g.wrongChatters = [];
  g.voters = new Map();
  g.usedAppIds = used;

  broadcast(room);
  return serializeRoom(room);
}

export function toggleTugPause(userId: string) {
  const room = rooms.get(userId);
  if (
    !room ||
    !room.game ||
    room.game.type !== "tug_of_war" ||
    room.game.status !== "running"
  ) {
    throw new Error("No active Tug of War game");
  }
  room.game.paused = !room.game.paused;
  broadcast(room);
  return serializeRoom(room);
}

export function stopTwitchGame(userId: string) {
  const room = rooms.get(userId);
  if (!room) return serializeRoom(undefined);
  stopTimer(room);
  if (room.game) {
    room.game.status = "finished";
  }
  broadcast(room);
  return serializeRoom(room);
}
