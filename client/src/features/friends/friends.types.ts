export interface FriendEntry {
  friendshipId: string;
  user: { id: string; username: string };
}

export interface FriendsResponse {
  friends: FriendEntry[];
  incomingRequests: FriendEntry[];
  outgoingRequests: FriendEntry[];
}

export interface FriendsUiState {
  friendToRemove: FriendEntry | null;
  error: string | null;
  success: string | null;
}
