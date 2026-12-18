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
