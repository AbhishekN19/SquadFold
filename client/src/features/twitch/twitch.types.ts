export type TwitchGameType = "tug_of_war" | "higher_lower" | "word_scramble";

export interface ChatMessageItem {
  username: string;
  message: string;
  at: number;
}

export interface HigherLowerGameItem {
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

export interface TwitchRoomState {
  connected: boolean;
  channel: string | null;
  recentChat: ChatMessageItem[];
  lifetimeLeaderboard: { username: string; points: number }[];
  mvpLeaderboard: { username: string; points: number }[];
  game: ActiveTwitchGame | null;
}

export interface TwitchLeaderboardResponse {
  channel: string | null;
  leaderboard: { username: string; points: number }[];
}
