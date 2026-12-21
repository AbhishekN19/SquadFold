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
