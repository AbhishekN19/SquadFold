import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { useAuth } from "../auth";
import {
  useAcceptFriendRequestMutation,
  useGetFriendsQuery,
  useRemoveFriendshipMutation,
  useSendFriendRequestMutation,
} from "./friends.api";
import { setFriendsFeedback, setFriendToRemove } from "./friends.slice";
import type { FriendEntry } from "./friends.types";

function getErrorMessage(err: unknown): string {
  return (
    (err as { data?: { error?: string } })?.data?.error ??
    "Something went wrong"
  );
}

export function useFriends() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { friendToRemove, error, success } = useAppSelector(
    (state) => state.friends,
  );

  const { data, isLoading, isError } = useGetFriendsQuery(undefined, {
    skip: !user,
  });
  const [sendRequestMutation, { isLoading: isSending }] =
    useSendFriendRequestMutation();
  const [acceptRequestMutation] = useAcceptFriendRequestMutation();
  const [removeFriendshipMutation, { isLoading: isRemoving }] =
    useRemoveFriendshipMutation();

  async function sendRequest(username: string): Promise<boolean> {
    dispatch(setFriendsFeedback({ error: null, success: null }));
    try {
      await sendRequestMutation({ username }).unwrap();
      dispatch(
        setFriendsFeedback({
          success: `Friend request sent to ${username.trim()}`,
        }),
      );
      return true;
    } catch (err) {
      dispatch(setFriendsFeedback({ error: getErrorMessage(err) }));
      return false;
    }
  }

  async function acceptRequest(friendshipId: string) {
    dispatch(setFriendsFeedback({ error: null, success: null }));
    try {
      await acceptRequestMutation(friendshipId).unwrap();
    } catch (err) {
      dispatch(setFriendsFeedback({ error: getErrorMessage(err) }));
    }
  }

  async function removeFriendship(friendshipId: string) {
    dispatch(setFriendsFeedback({ error: null, success: null }));
    try {
      await removeFriendshipMutation(friendshipId).unwrap();
    } catch (err) {
      dispatch(setFriendsFeedback({ error: getErrorMessage(err) }));
    }
  }

  function openRemoveModal(friend: FriendEntry) {
    dispatch(setFriendToRemove(friend));
  }

  function closeRemoveModal() {
    dispatch(setFriendToRemove(null));
  }

  async function confirmRemove() {
    if (!friendToRemove) return;
    await removeFriendship(friendToRemove.friendshipId);
    dispatch(setFriendToRemove(null));
  }

  return {
    friends: data?.friends ?? [],
    incomingRequests: data?.incomingRequests ?? [],
    outgoingRequests: data?.outgoingRequests ?? [],
    isLoading,
    isError,
    isSending,
    isRemoving,
    friendToRemove,
    error,
    success,
    sendRequest,
    acceptRequest,
    removeFriendship,
    openRemoveModal,
    closeRemoveModal,
    confirmRemove,
  };
}
