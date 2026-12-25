import bcrypt from "bcryptjs";
import { type Response, Router } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { fetchSteamPlayerSummaries } from "../services/steamFriends.js";

const router = Router();

function setAuthCookie(res: Response, userId: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is missing in server/.env");
  }

  const token = jwt.sign({ userId }, secret, { expiresIn: "7d" });

  const isProd = process.env.NODE_ENV === "production";
  res.cookie("token", token, {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post("/signup", async (req, res) => {
  const { username, email, password } = req.body ?? {};

  if (!username || !email || !password) {
    res
      .status(400)
      .json({ error: "Username, Email and Password are required" });
    return;
  }

  if (typeof password !== "string" || password.length < 8) {
    res
      .status(400)
      .json({ error: "Password must be at least 8 characters long" });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const trimmedUsername = String(username).trim();
  const normalizedUsername = trimmedUsername.toLowerCase();

  if (trimmedUsername.length < 3 || trimmedUsername.length > 24) {
    res
      .status(400)
      .json({ error: "Username must be between 3 and 24 characters" });
    return;
  }

  const escapedUsername = trimmedUsername.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&",
  );

  const existing = await User.findOne({
    $or: [
      { email: normalizedEmail },
      { usernameLower: normalizedUsername },
      { username: new RegExp(`^${escapedUsername}$`, "i") },
    ],
  });
  if (existing) {
    res.status(409).json({ error: "Username or email already in use" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({
      username: trimmedUsername,
      usernameLower: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
    });

    setAuthCookie(res, user.id);
    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        twitchChannel: user.twitchChannel ?? null,
        steamId: user.steamId ?? null,
        steamAvatar: user.steamAvatar ?? null,
      },
    });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      res.status(409).json({ error: "Username or email already in use" });
      return;
    }
    throw err;
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    res.status(400).json({
      error: "Email and password are required",
    });
    return;
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    res.status(401).json({
      error: "Invalid email or password",
    });
    return;
  }
  setAuthCookie(res, user.id);
  res.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      twitchChannel: user.twitchChannel ?? null,
      steamId: user.steamId ?? null,
      steamAvatar: user.steamAvatar ?? null,
    },
  });
});

router.post("/logout", (_req, res) => {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
  });
  res.json({ ok: true });
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const user = await User.findById(req.userId).select("-passwordHash");
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (user.steamId && !user.steamAvatar) {
    try {
      const [summary] = await fetchSteamPlayerSummaries([user.steamId]);
      const avatar = summary?.avatarfull ?? summary?.avatarmedium;
      if (avatar) {
        user.steamAvatar = avatar;
        await user.save();
      }
    } catch {
      // Non-fatal: continue without avatar
    }
  }

  res.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      twitchChannel: user.twitchChannel ?? null,
      steamId: user.steamId ?? null,
      steamAvatar: user.steamAvatar ?? null,
    },
  });
});

export default router;
