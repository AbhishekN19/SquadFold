import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { ChallengeSubmission } from "../models/ChallengeSubmission.js";
import { Friendship } from "../models/Friendship.js";
import {
  calculateScore,
  getOrCreateTodayChallenge,
  getUserStreak,
} from "../services/challengeService.js";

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

export default router;
