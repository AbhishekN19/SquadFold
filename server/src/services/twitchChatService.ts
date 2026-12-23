import type { Response } from "express";
import tmi from "tmi.js";
import { PlaytimeSnapshot } from "../models/PlaytimeSnapshot.js";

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
  timer?: NodeJS.Timeout;
}

const rooms = new Map<string, StreamRoom>();

const TUG_CATEGORIES = [
  {
    name: "Animals",
    topic: "animals",
    fallback: [
      "dog", "cat", "lion", "tiger", "bear", "wolf", "eagle", "shark", "whale",
      "zebra", "monkey", "rabbit", "fox", "deer", "owl", "frog", "snake", "horse",
      "cow", "sheep", "elephant", "giraffe", "penguin", "dolphin", "turtle",
    ],
  },
  {
    name: "Fruits",
    topic: "fruit",
    fallback: [
      "apple", "banana", "orange", "mango", "grape", "pear", "peach", "plum",
      "cherry", "melon", "kiwi", "lemon", "lime", "berry", "strawberry",
      "pineapple", "papaya", "fig", "guava", "coconut", "watermelon", "blueberry",
    ],
  },
  {
    name: "Countries",
    topic: "countries",
    fallback: [
      "india", "japan", "france", "brazil", "canada", "germany", "italy",
      "spain", "mexico", "egypt", "china", "korea", "russia", "australia",
      "norway", "sweden", "peru", "chile", "kenya", "poland", "england", "portugal",
    ],
  },
  {
    name: "Sports",
    topic: "sports",
    fallback: [
      "soccer", "football", "basketball", "tennis", "cricket", "baseball",
      "hockey", "golf", "boxing", "rugby", "swimming", "cycling", "running",
      "volleyball", "badminton", "skiing", "surfing", "skating", "archery", "fencing",
    ],
  },
  {
    name: "Space",
    topic: "space",
    fallback: [
      "star", "planet", "moon", "sun", "mars", "jupiter", "saturn", "venus",
      "galaxy", "nebula", "comet", "asteroid", "orbit", "rocket", "astronaut",
      "meteor", "cosmos", "eclipse", "gravity", "telescope", "mercury", "pluto",
    ],
  },
  {
    name: "Music",
    topic: "music",
    fallback: [
      "guitar", "piano", "drums", "violin", "flute", "trumpet", "bass", "song",
      "melody", "rhythm", "chord", "beat", "album", "concert", "singer", "band",
      "tempo", "harmony", "jazz", "rock", "opera", "choir", "synth",
    ],
  },
  {
    name: "Food",
    topic: "food",
    fallback: [
      "pizza", "burger", "pasta", "sushi", "taco", "bread", "cheese", "rice",
      "steak", "salad", "soup", "cake", "cookie", "noodles", "curry",
      "sandwich", "bacon", "egg", "butter", "chicken", "pancake", "waffle",
    ],
  },
  {
    name: "Colors",
    topic: "colors",
    fallback: [
      "red", "blue", "green", "yellow", "black", "white", "orange", "purple",
      "pink", "brown", "gray", "cyan", "gold", "silver", "violet", "indigo",
      "teal", "maroon", "beige", "navy", "crimson", "magenta", "turquoise",
    ],
  },
];

async function fetchCategoryWords(
  topic: string,
  fallback: string[],
): Promise<Set<string>> {
  const words = new Set<string>(fallback);
  try {
    const [topicRes, mlRes] = await Promise.all([
      fetch(`https://api.datamuse.com/words?topics=${topic}&max=1000`),
      fetch(`https://api.datamuse.com/words?ml=${topic}&max=500`),
    ]);

    for (const res of [topicRes, mlRes]) {
      if (!res.ok) continue;
      const items = (await res.json()) as { word?: string }[];
      for (const item of items) {
        const clean = (item.word ?? "").toLowerCase().trim();
        if (/^[a-z]{2,25}$/.test(clean)) {
          words.add(clean);
        }
      }
    }
  } catch {
    // Fallback words remain available
  }
  return words;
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
  { appId: 578080, name: "PUBG: BATTLEGROUNDS", value: 3257248, label: "all-time peak players" },
  { appId: 2358720, name: "Black Myth: Wukong", value: 2415714, label: "all-time peak players" },
  { appId: 1623730, name: "Palworld", value: 2101867, label: "all-time peak players" },
  { appId: 730, name: "Counter-Strike 2", value: 1818773, label: "all-time peak players" },
  { appId: 2246340, name: "Monster Hunter Wilds", value: 1384608, label: "all-time peak players" },
  { appId: 1599340, name: "Lost Ark", value: 1325305, label: "all-time peak players" },
  { appId: 570, name: "Dota 2", value: 1295114, label: "all-time peak players" },
  { appId: 1091500, name: "Cyberpunk 2077", value: 1054388, label: "all-time peak players" },
  { appId: 1245620, name: "Elden Ring", value: 953426, label: "all-time peak players" },
  { appId: 1063730, name: "New World: Aeternum", value: 913634, label: "all-time peak players" },
  { appId: 990080, name: "Hogwarts Legacy", value: 879308, label: "all-time peak players" },
  { appId: 1086940, name: "Baldur's Gate 3", value: 875343, label: "all-time peak players" },
  { appId: 1568590, name: "Goose Goose Duck", value: 702845, label: "all-time peak players" },
  { appId: 1172470, name: "Apex Legends", value: 624473, label: "all-time peak players" },
  { appId: 892970, name: "Valheim", value: 502387, label: "all-time peak players" },
  { appId: 105600, name: "Terraria", value: 489886, label: "all-time peak players" },
  { appId: 377160, name: "Fallout 4", value: 472962, label: "all-time peak players" },
  { appId: 553850, name: "HELLDIVERS 2", value: 458709, label: "all-time peak players" },
  { appId: 945360, name: "Among Us", value: 447476, label: "all-time peak players" },
  { appId: 271590, name: "Grand Theft Auto V", value: 364548, label: "all-time peak players" },
  { appId: 582010, name: "Monster Hunter: World", value: 334684, label: "all-time peak players" },
  { appId: 1085660, name: "Destiny 2", value: 316750, label: "all-time peak players" },
  { appId: 440, name: "Team Fortress 2", value: 253997, label: "all-time peak players" },
  { appId: 252490, name: "Rust", value: 245243, label: "all-time peak players" },
  { appId: 413150, name: "Stardew Valley", value: 236614, label: "all-time peak players" },
  { appId: 238960, name: "Path of Exile", value: 229337, label: "all-time peak players" },
  { appId: 359550, name: "Tom Clancy's Rainbow Six Siege", value: 201933, label: "all-time peak players" },
  { appId: 230410, name: "Warframe", value: 189837, label: "all-time peak players" },
  { appId: 252950, name: "Rocket League", value: 147632, label: "all-time peak players" },
  { appId: 367520, name: "Hollow Knight", value: 72916, label: "all-time peak players" },
  { appId: 1145360, name: "Hades", value: 54240, label: "all-time peak players" },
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

function pickAllTimePeakGame(
  sessionUsedIds: Set<number>,
  currentMatchIds: Set<number>,
): HigherLowerGameItem {
  let available = ALL_TIME_PEAK_GAMES.filter(
    (g) => !sessionUsedIds.has(g.appId) && !currentMatchIds.has(g.appId),
  );

  if (available.length === 0) {
    sessionUsedIds.clear();
    available = ALL_TIME_PEAK_GAMES.filter(
      (g) => !currentMatchIds.has(g.appId),
    );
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

function resolveHigherLowerTurn(
  room: StreamRoom,
  choice: "higher" | "lower",
) {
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
      room.mvpScores[chatter] = (room.mvpScores[chatter] ?? 0) + 25;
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
        const isValid =
          team === "left"
            ? game.leftValidWords.has(lower)
            : game.rightValidWords.has(lower);
        if (isValid) {
          game.usedWords.add(lower);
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
          room.mvpScores[username] = (room.mvpScores[username] ?? 0) + 10;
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
      room.mvpScores[username] = (room.mvpScores[username] ?? 0) + 100;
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
      fetchCategoryWords(cat1.topic, cat1.fallback),
      fetchCategoryWords(cat2.topic, cat2.fallback),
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
    const gameA = pickAllTimePeakGame(room.usedHigherLowerAppIds, usedAppIds);
    const gameB = pickAllTimePeakGame(room.usedHigherLowerAppIds, usedAppIds);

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

export function pickHigherLower(
  userId: string,
  choice: "higher" | "lower",
) {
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
  const nextGameB = pickAllTimePeakGame(room.usedHigherLowerAppIds, used);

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
