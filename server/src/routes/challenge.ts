import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { ChallengeSubmission } from "../models/ChallengeSubmission.js";
import { Friendship } from "../models/Friendship.js";
import { User } from "../models/User.js";
import {
  calculateScore,
  getOrCreateTodayChallenge,
  getUserStreak,
} from "../services/challengeService.js";
import { SquadChallenge } from "../models/SquadChallenge.js";
import {
  getOrCreateSquadChallenge,
  getSquadVerdict,
} from "../services/squadChallengeService.js";
import { getTodayUtc } from "../services/steamSync.js";

const router = Router();
router.use(requireAuth);

interface PopulatedUser {
  _id: mongoose.Types.ObjectId;
  username: string;
}

router.get("/today", async (req: AuthRequest, res) => {
  const challenge = await getOrCreateTodayChallenge();

  const [mySub, streak, allFriendships] = await Promise.all([
    ChallengeSubmission.findOne({
      userId: req.userId,
      date: challenge.date,
    }).lean(),
    getUserStreak(req.userId!),
    Friendship.find({
      $or: [{ requester: req.userId }, { recipient: req.userId }],
    }).lean(),
  ]);

  const acceptedFriendIds = new Set<string>();
  const pendingFriendIds = new Set<string>();

  for (const f of allFriendships) {
    const otherId =
      String(f.requester) === req.userId
        ? String(f.recipient)
        : String(f.requester);
    if (f.status === "accepted") {
      acceptedFriendIds.add(otherId);
    } else {
      pendingFriendIds.add(otherId);
    }
  }

  const squadIds = [req.userId!, ...acceptedFriendIds];

  const [globalDocs, squadDocs] = await Promise.all([
    ChallengeSubmission.find({ date: challenge.date })
      .sort({ score: -1, durationMs: 1 })
      .limit(25)
      .populate("userId", "username")
      .lean(),
    ChallengeSubmission.find({
      date: challenge.date,
      userId: { $in: squadIds },
    })
      .sort({ score: -1, durationMs: 1 })
      .populate("userId", "username")
      .lean(),
  ]);

  const formatEntry = (doc: (typeof globalDocs)[number]) => {
    const u = doc.userId as unknown as PopulatedUser;
    const uid = String(u._id);
    const friendshipStatus =
      uid === req.userId
        ? "self"
        : acceptedFriendIds.has(uid)
          ? "friend"
          : pendingFriendIds.has(uid)
            ? "pending"
            : "none";

    return {
      userId: uid,
      username: u.username,
      score: doc.score,
      correctCount: doc.correctCount,
      totalQuestions: doc.totalQuestions,
      durationMs: doc.durationMs,
      friendshipStatus,
    };
  };

  res.json({
    date: challenge.date,
    title: challenge.title,
    streak,
    questions: challenge.questions.map((q) => ({
      prompt: q.prompt,
      options: q.options,
      ...(mySub ? { correctIndex: q.correctIndex } : {}),
    })),
    submission: mySub
      ? {
          answers: mySub.answers,
          correctCount: mySub.correctCount,
          totalQuestions: mySub.totalQuestions,
          durationMs: mySub.durationMs,
          score: mySub.score,
        }
      : null,
    squadLeaderboard: squadDocs.map(formatEntry),
    globalLeaderboard: globalDocs.map(formatEntry),
  });
});

router.post("/submit", async (req: AuthRequest, res) => {
  const { answers, durationMs } = req.body ?? {};
  const challenge = await getOrCreateTodayChallenge();

  if (
    !Array.isArray(answers) ||
    answers.length !== challenge.questions.length ||
    !answers.every((a) => Number.isInteger(a) && a >= 0)
  ) {
    res.status(400).json({ error: "Invalid answers" });
    return;
  }

  const safeDurationMs =
    typeof durationMs === "number" && durationMs > 0 ? durationMs : 60000;

  const existing = await ChallengeSubmission.findOne({
    userId: req.userId,
    date: challenge.date,
  });
  if (existing) {
    res.status(409).json({ error: "You already completed today's challenge" });
    return;
  }

  let correctCount = 0;
  challenge.questions.forEach((q, idx) => {
    if (answers[idx] === q.correctIndex) correctCount++;
  });

  const score = calculateScore(correctCount, safeDurationMs);

  const sub = await ChallengeSubmission.create({
    userId: req.userId,
    date: challenge.date,
    answers,
    correctCount,
    totalQuestions: challenge.questions.length,
    durationMs: safeDurationMs,
    score,
  });

  const streak = await getUserStreak(req.userId!);

  res.status(201).json({
    submission: {
      answers: sub.answers,
      correctCount: sub.correctCount,
      totalQuestions: sub.totalQuestions,
      durationMs: sub.durationMs,
      score: sub.score,
    },
    streak,
    correctAnswers: challenge.questions.map((q) => q.correctIndex),
  });
});

router.get("/squad/today", async (req: AuthRequest, res) => {
  const friendships = await Friendship.find({
    status: "accepted",
    $or: [{ requester: req.userId }, { recipient: req.userId }],
  }).lean();

  const friendIds = friendships.map((f) =>
    String(f.requester) === req.userId
      ? String(f.recipient)
      : String(f.requester),
  );

  const currentUser = await User.findById(req.userId).select("steamId").lean();

  if (friendIds.length <= 1 && !currentUser?.steamId) {
    res.json({
      unlocked: false,
      reason: "need_friends",
      friendCount: friendIds.length,
      requiredFriends: 2,
    });
    return;
  }

  const squadIds = [req.userId!, ...friendIds];
  const { challenge, enoughData } = await getOrCreateSquadChallenge(
    req.userId!,
    squadIds,
    currentUser?.steamId,
  );

  if (!enoughData || !challenge) {
    res.json({
      unlocked: false,
      reason: "need_steam_sync",
      friendCount: friendIds.length,
      requiredFriends: 2,
    });
    return;
  }

  const submitted =
    Array.isArray(challenge.answers) && challenge.answers.length > 0;

  const leaderboardDocs = await SquadChallenge.find({
    date: challenge.date,
    userId: { $in: squadIds },
    score: { $ne: null },
  })
    .sort({ score: -1, durationMs: 1 })
    .populate("userId", "username")
    .lean();

  const squadLeaderboard = leaderboardDocs.map((doc) => {
    const u = doc.userId as unknown as PopulatedUser;
    const uid = String(u._id);
    return {
      userId: uid,
      username: u.username,
      score: doc.score ?? 0,
      correctCount: doc.correctCount ?? 0,
      totalQuestions: doc.questions.length,
      durationMs: doc.durationMs ?? 0,
      friendshipStatus: uid === req.userId ? "self" : "friend",
    };
  });

  res.json({
    unlocked: true,
    date: challenge.date,
    questions: challenge.questions.map((q) => ({
      prompt: q.prompt,
      options: q.options,
      imageUrl: q.imageUrl ?? null,
      ...(submitted ? { correctIndex: q.correctIndex } : {}),
    })),
    submission: submitted
      ? {
          answers: challenge.answers!,
          correctCount: challenge.correctCount!,
          totalQuestions: challenge.questions.length,
          durationMs: challenge.durationMs!,
          score: challenge.score!,
          verdict: getSquadVerdict(
            challenge.correctCount!,
            challenge.questions.length,
          ),
        }
      : null,
    squadLeaderboard,
  });
});

router.post("/squad/submit", async (req: AuthRequest, res) => {
  const { answers, durationMs } = req.body ?? {};
  const date = getTodayUtc();

  const doc = await SquadChallenge.findOne({ userId: req.userId, date });
  if (!doc) {
    res.status(404).json({ error: "Squad challenge not found for today" });
    return;
  }

  if (Array.isArray(doc.answers) && doc.answers.length > 0) {
    res.status(409).json({ error: "You already completed today's squad quiz" });
    return;
  }

  if (
    !Array.isArray(answers) ||
    answers.length !== doc.questions.length ||
    !answers.every((a) => Number.isInteger(a) && a >= 0)
  ) {
    res.status(400).json({ error: "Invalid answers" });
    return;
  }

  const safeDurationMs =
    typeof durationMs === "number" && durationMs > 0 ? durationMs : 60000;

  let correctCount = 0;
  doc.questions.forEach((q, idx) => {
    if (answers[idx] === q.correctIndex) correctCount++;
  });

  const score = calculateScore(correctCount, safeDurationMs);
  doc.answers = answers;
  doc.correctCount = correctCount;
  doc.durationMs = safeDurationMs;
  doc.score = score;
  await doc.save();

  res.status(201).json({
    submission: {
      answers: doc.answers,
      correctCount: doc.correctCount,
      totalQuestions: doc.questions.length,
      durationMs: doc.durationMs,
      score: doc.score,
      verdict: getSquadVerdict(correctCount, doc.questions.length),
    },
    correctAnswers: doc.questions.map((q) => q.correctIndex),
  });
});

export default router;
