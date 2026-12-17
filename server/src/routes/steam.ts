import { Router } from "express";
import { AuthRequest, requireAuth } from "../middleware/auth";
import { User } from "../models/User";

const router = Router();
const STEAM_OPENID_URL = "https://steamcommunity.com/openid/login";

function getClientUrl(): string {
  return (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
}

router.get("/auth", requireAuth, (_req, res) => {
  const clientUrl = getClientUrl();
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": `${clientUrl}/api/steam/callback`,
    "openid.realm": clientUrl,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });

  res.redirect(`${STEAM_OPENID_URL}?${params.toString()}`);
});

router.get("/callback", requireAuth, async (req: AuthRequest, res) => {
  const clientUrl = getClientUrl();

  if (req.query["openid.mode"] === "cancel") {
    res.redirect(`${clientUrl}/?steam=cancelled`);
    return;
  }
  const verifyParams = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string") {
      verifyParams.set(key, value);
    }
  }
  verifyParams.set("openid.mode", "check_authentication");

  const verifyRes = await fetch(STEAM_OPENID_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: verifyParams.toString(),
  });

  const bodyText = await verifyRes.text();
  if (!bodyText.includes("is_valid:true")) {
    res.redirect(`${clientUrl}/?steam=invalid`);
    return;
  }

  const claimedId = String(req.query["openid.claimed_id"] ?? "");
  const match = claimedId.match(
    /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/,
  );
  if (!match) {
    res.redirect(`${clientUrl}/?steam=invalid`);
    return;
  }

  const steamId = match[1];
  const existing = await User.findOne({
    steamId,
    _id: { $ne: req.userId },
  });
  if (existing) {
    res.redirect(`${clientUrl}/?steam=taken`);
    return;
  }

  await User.findByIdAndUpdate(req.userId, { steamId });
  res.redirect(`${clientUrl}/?steam=linked`);
});

router.delete("/unlink", requireAuth, async (req: AuthRequest, res) => {
  await User.findByIdAndUpdate(req.userId, { $unset: { steamId: 1 } });
  res.json({ ok: true });
});

export default router;
