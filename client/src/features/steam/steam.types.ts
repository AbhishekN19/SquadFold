export interface SteamGameActivity {
  appId: number;
  name: string;
  weeklyMinutes: number;
  totalMinutes: number;
}

export type SteamMemberStatus =
  | "unlinked"
  | "pending_sync"
  | "private"
  | "synced";

export interface SquadMemberActivity {
  userId: string;
  username: string;
  status: SteamMemberStatus;
  games: SteamGameActivity[];
}

export interface SteamActivityResponse {
  squad: SquadMemberActivity[];
}

export interface AchievementUnlock {
  apiName: string;
  name: string;
  description: string;
  unlockTime: number;
}

export interface SquadAchievementEntry {
  userId: string;
  username: string;
  available: boolean;
  unlockedCount: number;
  totalCount: number;
  percent: number;
  recentUnlocked: AchievementUnlock[];
}

export interface GameAchievementsResponse {
  appId: number;
  squad: SquadAchievementEntry[];
}

export interface SteamFriendEntry {
  steamId: string;
  personaName: string;
  avatar: string;
  onlineState: number;
  gameExtraInfo: string | null;
  inSquadFold: boolean;
  squadFoldUsername: string | null;
}

export interface SteamFriendsResponse {
  friends: SteamFriendEntry[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  privacyRestricted: boolean;
}

export type RecommendMode = "unplayed" | "revisit";

export interface RecommendedGame {
  appId: number;
  name: string;
  playtimeMinutes: number;
  playtime2WeeksMinutes: number;
  headerImage: string;
  storeUrl: string;
  genres: string[];
  shortDescription: string | null;
  metacritic: number | null;
}

export interface SteamRecommendResponse {
  mode: RecommendMode;
  privacyRestricted: boolean;
  totalLibraryCount: number;
  matchingCount: number;
  recommendations: RecommendedGame[];
}
