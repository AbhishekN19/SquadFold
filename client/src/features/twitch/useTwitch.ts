import { useEffect, useState } from "react";
import {
  useConnectTwitchMutation,
  useDisconnectTwitchMutation,
  useNextHigherLowerTurnMutation,
  usePickHigherLowerMutation,
  useStartTwitchGameMutation,
  useStopTwitchGameMutation,
  useToggleTwitchPauseMutation,
} from "./twitch.api";
import type { TwitchGameType, TwitchRoomState } from "./twitch.types";

const EMPTY_ROOM: TwitchRoomState = {
  connected: false,
  channel: null,
  recentChat: [],
  mvpLeaderboard: [],
  game: null,
};

export function useTwitch() {
  const [room, setRoom] = useState<TwitchRoomState>(EMPTY_ROOM);
  const [error, setError] = useState<string | null>(null);

  const [connectMut, { isLoading: isConnecting }] = useConnectTwitchMutation();
  const [disconnectMut] = useDisconnectTwitchMutation();
  const [startMut, { isLoading: isStarting }] = useStartTwitchGameMutation();
  const [stopMut] = useStopTwitchGameMutation();
  const [pickMut] = usePickHigherLowerMutation();
  const [nextTurnMut, { isLoading: isAdvancing }] =
    useNextHigherLowerTurnMutation();
  const [togglePauseMut] = useToggleTwitchPauseMutation();

  useEffect(() => {
    if (!room.connected) return;

    const es = new EventSource("/api/twitch/stream", { withCredentials: true });
    es.onmessage = (event) => {
      try {
        setRoom(JSON.parse(event.data) as TwitchRoomState);
      } catch {
        // Ignore malformed events
      }
    };
    return () => es.close();
  }, [room.connected]);

  async function connect(channel: string) {
    setError(null);
    try {
      const next = await connectMut({ channel }).unwrap();
      setRoom(next);
    } catch (err) {
      setError(
        (err as { data?: { error?: string } })?.data?.error ??
          "Could not connect to Twitch",
      );
    }
  }

  async function disconnect() {
    setError(null);
    await disconnectMut();
    setRoom(EMPTY_ROOM);
  }

  async function startGame(gameType: TwitchGameType) {
    setError(null);
    try {
      const next = await startMut({ gameType }).unwrap();
      setRoom(next);
    } catch (err) {
      setError(
        (err as { data?: { error?: string } })?.data?.error ??
          "Could not start game",
      );
    }
  }

  async function stopGame() {
    const next = await stopMut().unwrap();
    setRoom(next);
  }

  async function pickHigherLower(choice: "higher" | "lower") {
    setError(null);
    try {
      const next = await pickMut({ choice }).unwrap();
      setRoom(next);
    } catch (err) {
      setError(
        (err as { data?: { error?: string } })?.data?.error ??
          "Could not submit pick",
      );
    }
  }

  async function nextHigherLowerTurn() {
    setError(null);
    try {
      const next = await nextTurnMut().unwrap();
      setRoom(next);
    } catch (err) {
      setError(
        (err as { data?: { error?: string } })?.data?.error ??
          "Could not load next turn",
      );
    }
  }

  async function togglePause() {
    setError(null);
    try {
      const next = await togglePauseMut().unwrap();
      setRoom(next);
    } catch (err) {
      setError(
        (err as { data?: { error?: string } })?.data?.error ??
          "Could not toggle pause",
      );
    }
  }

  return {
    room,
    error,
    isConnecting,
    isStarting,
    isAdvancing,
    connect,
    disconnect,
    startGame,
    stopGame,
    pickHigherLower,
    nextHigherLowerTurn,
    togglePause,
  };
}
