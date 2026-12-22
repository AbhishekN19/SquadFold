import { PlaytimeSnapshot } from "../models/PlaytimeSnapshot.js";
import { SquadChallenge } from "../models/SquadChallenge.js";
import { User } from "../models/User.js";
import {
  fetchPublicSteamGames,
  fetchSteamFriendIds,
  fetchSteamPlayerSummaries,
  sortSteamFriendsByPriority,
} from "./steamFriends.js";
import { getTodayUtc } from "./steamSync.js";

interface SquadQuestionSeed {
  prompt: string;
  options: string[];
  correctIndex: number;
  imageUrl?: string | null;
}

interface PlayerGameData {
  userId: string;
  username: string;
  games: { appId: number; name: string; playtimeForever: number }[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildBlurredBannerQuestion(
  players: PlayerGameData[],
): SquadQuestionSeed | null {
  const allGames = new Map<
    number,
    { appId: number; name: string; owner: string }
  >();
  for (const p of players) {
    for (const g of p.games.slice(0, 10)) {
      if (!allGames.has(g.appId)) {
        allGames.set(g.appId, {
          appId: g.appId,
          name: g.name,
          owner: p.username,
        });
      }
    }
  }

  const pool = [...allGames.values()];
  if (pool.length < 4) return null;

  const picked = shuffle(pool).slice(0, 4);
  const target = picked[0];
  const options = shuffle(picked.map((g) => g.name));

  return {
    prompt: `Guess this game from ${target.owner}'s Steam library!`,
    options,
    correctIndex: options.indexOf(target.name),
    imageUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${target.appId}/header.jpg`,
  };
}

function buildMostHoursQuestion(
  players: PlayerGameData[],
): SquadQuestionSeed | null {
  if (players.length < 2) return null;

  const gameOwners = new Map<
    string,
    { username: string; playtime: number }[]
  >();
  for (const p of players) {
    for (const g of p.games.slice(0, 10)) {
      const list = gameOwners.get(g.name) ?? [];
      list.push({ username: p.username, playtime: g.playtimeForever });
      gameOwners.set(g.name, list);
    }
  }

  const candidates = [...gameOwners.entries()].filter(
    ([, owners]) => owners.length >= 2,
  );

  const chosen = candidates.length > 0 ? shuffle(candidates)[0] : null;

  if (chosen) {
    const [gameName, owners] = chosen;
    const sorted = [...owners].sort((a, b) => b.playtime - a.playtime);
    const winner = sorted[0].username;
    const options = shuffle(players.map((p) => p.username)).slice(0, 4);
    if (!options.includes(winner)) options[0] = winner;
    const finalOptions = shuffle(options);

    return {
      prompt: `Who in your squad has the most hours in ${gameName}?`,
      options: finalOptions,
      correctIndex: finalOptions.indexOf(winner),
      imageUrl: null,
    };
  }

  return null;
}

function buildTopGameQuestion(
  players: PlayerGameData[],
): SquadQuestionSeed | null {
  const candidates = players.filter((p) => p.games.length >= 4);
  if (candidates.length === 0) return null;

  const friend = shuffle(candidates)[0];
  const sorted = [...friend.games].sort(
    (a, b) => b.playtimeForever - a.playtimeForever,
  );
  const topGame = sorted[0].name;
  const decoys = shuffle(sorted.slice(1, 10).map((g) => g.name)).slice(0, 3);
  const options = shuffle([topGame, ...decoys]);

  return {
    prompt: `Which of these games has ${friend.username} logged the most hours in?`,
    options,
    correctIndex: options.indexOf(topGame),
    imageUrl: null,
  };
}

export function getSquadVerdict(
  correctCount: number,
  totalQuestions: number,
): string {
  if (totalQuestions > 0 && correctCount === totalQuestions) {
    return "Maybe stalk your friends less, but you really know them well!";
  }
  if (correctCount >= Math.ceil(totalQuestions / 2)) {
    return "Solid squad IQ — you actually pay attention in Discord!";
  }
  return "Time to check the Steam Activity tab... you barely know your own squad!";
}

export async function getOrCreateSquadChallenge(
  userId: string,
  squadIds: string[],
  userSteamId?: string | null,
) {
  const date = getTodayUtc();
  const existing = await SquadChallenge.findOne({ userId, date });
  if (existing) return { challenge: existing, enoughData: true };

  // 1. Prioritize SquadFold friends first
  const users = await User.find({
    _id: { $in: squadIds },
    steamId: { $exists: true, $ne: null },
  }).select("username steamId");

  const snapshots = await PlaytimeSnapshot.find({
    userId: { $in: users.map((u) => u.id) },
    privacyRestricted: false,
  }).sort({ date: -1 });

  const latestByUser = new Map<string, (typeof snapshots)[number]>();
  for (const snap of snapshots) {
    const uid = String(snap.userId);
    if (!latestByUser.has(uid)) latestByUser.set(uid, snap);
  }

  const players: PlayerGameData[] = [];
  const usedSteamIds = new Set<string>();

  for (const u of users) {
    if (u.steamId) usedSteamIds.add(u.steamId);
    const snap = latestByUser.get(u.id);
    if (snap && snap.games.length > 0) {
      players.push({
        userId: u.id,
        username: u.username,
        games: snap.games,
      });
    }
  }

  // 2. Fallback to online/active Steam friends if we need more players
  if (players.length < 2 && userSteamId) {
    try {
      const { ids } = await fetchSteamFriendIds(userSteamId);
      const remainingIds = ids.filter((id) => !usedSteamIds.has(id));
      const summaries = await fetchSteamPlayerSummaries(remainingIds);
      const prioritized = sortSteamFriendsByPriority(
        summaries.map((s) => ({
          steamId: s.steamid,
          personaName: s.personaname,
          onlineState: s.personastate,
          gameExtraInfo: s.gameextrainfo ?? null,
          inSquadFold: false,
        })),
      ).slice(0, 8);

      const gameResults = await Promise.all(
        prioritized.map(async (friend) => ({
          friend,
          games: await fetchPublicSteamGames(friend.steamId),
        })),
      );

      for (const { friend, games } of gameResults) {
        if (games.length > 0) {
          players.push({
            userId: `steam:${friend.steamId}`,
            username: friend.personaName,
            games,
          });
        }
        if (players.length >= 4) break;
      }
    } catch (err) {
      console.warn("Steam friend fallback failed:", err);
    }
  }

  const questions: SquadQuestionSeed[] = [];
  const q1 = buildBlurredBannerQuestion(players);
  if (q1) questions.push(q1);

  const q2 = buildMostHoursQuestion(players);
  if (q2) questions.push(q2);

  const q3 = buildTopGameQuestion(players);
  if (q3) questions.push(q3);

  // Fill up to 3 if some question types didn't have enough overlap
  if (questions.length > 0 && questions.length < 3) {
    const extraBanner = buildBlurredBannerQuestion(players);
    if (
      extraBanner &&
      !questions.some((q) => q.imageUrl === extraBanner.imageUrl)
    ) {
      questions.push(extraBanner);
    }
  }

  if (questions.length === 0) {
    return { challenge: null, enoughData: false };
  }

  try {
    const created = await SquadChallenge.create({
      userId,
      date,
      questions,
    });
    return { challenge: created, enoughData: true };
  } catch {
    const retry = await SquadChallenge.findOne({ userId, date });
    return { challenge: retry, enoughData: Boolean(retry) };
  }
}
