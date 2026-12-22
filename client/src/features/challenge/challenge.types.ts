export interface ChallengeQuestion {
  prompt: string;
  options: string[];
  correctIndex?: number;
}

export interface ChallengeSubmission {
  answers: number[];
  correctCount: number;
  totalQuestions: number;
  durationMs: number;
  score: number;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationMs: number;
  friendshipStatus: "self" | "friend" | "pending" | "none";
}

export interface TodayChallengeResponse {
  date: string;
  title: string;
  streak: number;
  questions: ChallengeQuestion[];
  submission: ChallengeSubmission | null;
  squadLeaderboard: LeaderboardEntry[];
  globalLeaderboard: LeaderboardEntry[];
}

export interface SubmitChallengePayload {
  answers: number[];
  durationMs: number;
}

export interface SquadChallengeQuestion {
  prompt: string;
  options: string[];
  imageUrl: string | null;
  correctIndex?: number;
}

export interface SquadChallengeSubmission extends ChallengeSubmission {
  verdict: string;
}

export type TodaySquadChallengeResponse =
  | {
      unlocked: false;
      reason: "need_friends" | "need_steam_sync";
      friendCount: number;
      requiredFriends: number;
    }
  | {
      unlocked: true;
      date: string;
      questions: SquadChallengeQuestion[];
      submission: SquadChallengeSubmission | null;
      squadLeaderboard: LeaderboardEntry[];
    };
