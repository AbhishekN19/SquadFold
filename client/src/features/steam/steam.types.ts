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
