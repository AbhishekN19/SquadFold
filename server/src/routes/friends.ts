import { Router } from "express";
import { AuthRequest, requireAuth } from "../middleware/auth";
import mongoose from "mongoose";
import { Friendship } from "../models/Friendship";
import { User } from "../models/User";

const router = Router();
router.use(requireAuth);

interface PopulatedUser {
  _id: mongoose.Types.ObjectId;
  username: string;
}

router.get("/", async (req: AuthRequest, res) => {
  const docs = await Friendship.find({
    $or: [{ requester: req.userId }, { recipient: req.userId }],
  })
    .populate("requester", "username")
    .populate("recipient", "username");

  const friends: {
    friendshipId: string;
    user: { id: string; username: string };
  }[] = [];
  const incomingRequests: typeof friends = [];
  const outgoingRequests: typeof friends = [];

  for (const doc of docs) {
    const requester = doc.requester as unknown as PopulatedUser;
    const recipient = doc.recipient as unknown as PopulatedUser;
    const isRequester = String(requester._id) === req.userId;
    const other = isRequester ? recipient : requester;

    const entry = {
      friendshipId: doc.id,
      user: { id: String(other._id), username: other.username },
    };
    if (doc.status === "accepted") {
      friends.push(entry);
    } else if (isRequester) {
      outgoingRequests.push(entry);
    } else {
      incomingRequests.push(entry);
    }
  }

  res.json({ friends, incomingRequests, outgoingRequests });
});

router.post("/request", async (req: AuthRequest, res) => {
  const { username } = req.body ?? {};
  if (!username || typeof username !== "string") {
    res.status(400).json({ error: "username is required" });
    return;
  }

  const trimmedUsername = username.trim();
  const normalizedUsername = trimmedUsername.toLowerCase();
  const escaped = trimmedUsername.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const target = await User.findOne({
    $or: [
      { usernameLower: normalizedUsername },
      { username: new RegExp(`^${escaped}$`, "i") },
    ],
  });
  if (!target) {
    res.status(404).json({ error: "user not found" });
    return;
  }

  if (target.id === req.userId) {
    res
      .status(400)
      .json({ error: "You cannot send a friend request to yourself" });
    return;
  }

  const existing = await Friendship.findOne({
    $or: [
      { requester: req.userId, recipient: target.id },
      { requester: target.id, recipient: req.userId },
    ],
  });

  if (existing) {
    res.status(409).json({
      error:
        existing.status === "accepted"
          ? "You are already friends"
          : "A friend request is already pending",
    });
    return;
  }

  const friendship = await Friendship.create({
    requester: req.userId,
    recipient: target.id,
  });

  res.status(201).json({
    friendshipId: friendship.id,
    status: friendship.status,
  });
});

router.post("/accept/:id", async (req: AuthRequest, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ error: "Invalid friendship id" });
    return;
  }

  const doc = await Friendship.findById(id);
  if (!doc) {
    res.status(404).json({ error: "Friend request not found" });
    return;
  }

  if (String(doc.recipient) !== req.userId) {
    res.status(403).json({ error: "Only the recipient can accept a request" });
    return;
  }
  if (doc.status === "accepted") {
    res.status(400).json({ error: "Friend request already accepted" });
    return;
  }

  doc.status = "accepted";
  await doc.save();
  res.json({ ok: true });
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ error: "Invalid friendship id" });
    return;
  }
  const doc = await Friendship.findById(id);
  if (!doc) {
    res.status(404).json({ error: "Friend Request not found" });
    return;
  }

  const isParticipant =
    String(doc.requester) === req.userId ||
    String(doc.recipient) === req.userId;

  if (!isParticipant) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await doc.deleteOne();
  res.json({ ok: true });
});

export default router;
