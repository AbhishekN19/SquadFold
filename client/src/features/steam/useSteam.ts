import { useAuth } from "../auth";
import { useUnlinkSteamMutation } from "./steam.api";

export function useSteam() {
  const { user } = useAuth();
  const [unlinkMutation, { isLoading: isUnlinking }] = useUnlinkSteamMutation();

  function linkSteam() {
    window.location.href = "/api/steam/auth";
  }

  async function unlinkSteam() {
    await unlinkMutation().unwrap();
  }

  return {
    steamId: user?.steamId ?? null,
    isLinked: Boolean(user?.steamId),
    isUnlinking,
    linkSteam,
    unlinkSteam,
  };
}
