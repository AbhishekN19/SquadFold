import { API_ORIGIN } from "../../store/api";
import { useAuth } from "../auth";
import {
  useGetSteamActivityQuery,
  useSyncSteamMutation,
  useUnlinkSteamMutation,
} from "./steam.api";

export function useSteam() {
  const { user } = useAuth();
  const { data: activityData, isLoading: isLoadingActivity } =
    useGetSteamActivityQuery(undefined, { skip: !user });
  const [syncMutation, { isLoading: isSyncing }] = useSyncSteamMutation();
  const [unlinkMutation, { isLoading: isUnlinking }] = useUnlinkSteamMutation();

  function linkSteam() {
    window.location.href = `${API_ORIGIN}/api/steam/auth`;
  }

  async function syncSteam() {
    await syncMutation().unwrap();
  }

  async function unlinkSteam() {
    await unlinkMutation().unwrap();
  }

  return {
    steamId: user?.steamId ?? null,
    isLinked: Boolean(user?.steamId),
    isUnlinking,
    isSyncing,
    isLoadingActivity,
    squadActivity: activityData?.squad ?? [],
    linkSteam,
    syncSteam,
    unlinkSteam,
  };
}
