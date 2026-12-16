import { useState, type SubmitEvent } from "react";
import {
  useAcceptFriendRequestMutation,
  useGetFriendsQuery,
  useRemoveFriendshipMutation,
  useSendFriendRequestMutation,
  type FriendEntry,
} from "../store/api";

function getErrorMessage(err: unknown): string {
  return (
    (err as { data?: { error?: string } })?.data?.error ??
    "Something went wrong"
  );
}

export default function FriendsPanel() {
  const { data, isLoading, isError } = useGetFriendsQuery();
  const [sendRequest] = useSendFriendRequestMutation();
  const [acceptRequest] = useAcceptFriendRequestMutation();
  const [removeFriendship] = useRemoveFriendshipMutation();

  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [friendToRemove, setFriendToRemove] = useState<FriendEntry | null>(
    null,
  );

  async function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      await sendRequest({ username }).unwrap();
      setSuccess(`Friend request sent to ${username.trim()}`);
      setUsername("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleConfirmRemove() {
    if (!friendToRemove) return;
    setError("");
    try {
      await removeFriendship(friendToRemove.friendshipId).unwrap();
      setFriendToRemove(null);
    } catch (err) {
      setError(getErrorMessage(err));
      setFriendToRemove(null);
    }
  }

  if (isLoading) return <p>Loading friends...</p>;
  if (isError || !data) return <p>Could not load friends.</p>;

  return (
    <section style={{ marginTop: "2rem" }}>
      <h2>Friends</h2>

      <form
        onSubmit={handleSend}
        style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}
      >
        <input
          type="text"
          placeholder="Add friend by username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <button type="submit">Send Request</button>
      </form>

      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <h3>Incoming Requests ({data.incomingRequests.length})</h3>
      {data.incomingRequests.length === 0 ? (
        <p>None</p>
      ) : (
        <ul>
          {data.incomingRequests.map((req) => (
            <li key={req.friendshipId}>
              {req.user.username}{" "}
              <button
                type="button"
                onClick={() => acceptRequest(req.friendshipId)}
              >
                Accept
              </button>{" "}
              <button
                type="button"
                onClick={() => removeFriendship(req.friendshipId)}
              >
                Decline
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3>Outgoing Requests ({data.outgoingRequests.length})</h3>
      {data.outgoingRequests.length === 0 ? (
        <p>None</p>
      ) : (
        <ul>
          {data.outgoingRequests.map((req) => (
            <li key={req.friendshipId}>
              {req.user.username}{" "}
              <button
                type="button"
                onClick={() => removeFriendship(req.friendshipId)}
              >
                Cancel
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3>Your Squad ({data.friends.length})</h3>
      {data.friends.length === 0 ? (
        <p>No friends added yet.</p>
      ) : (
        <ul>
          {data.friends.map((f) => (
            <li key={f.friendshipId}>
              {f.user.username}{" "}
              <button type="button" onClick={() => setFriendToRemove(f)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {friendToRemove && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-friend-title"
          onClick={() => setFriendToRemove(null)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#1e1e1e",
              color: "#fff",
              padding: "1.5rem",
              borderRadius: "8px",
              maxWidth: 360,
              width: "90%",
              boxShadow: "0 10px 25px rgba(0, 0, 0, 0.4)",
            }}
          >
            <h3 id="remove-friend-title" style={{ marginTop: 0 }}>
              Remove friend?
            </h3>
            <p>
              Are you sure you want to remove{" "}
              <strong>{friendToRemove.user.username}</strong> from your squad?
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "0.5rem",
                marginTop: "1rem",
              }}
            >
              <button type="button" onClick={() => setFriendToRemove(null)}>
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemove}
                style={{ backgroundColor: "crimson", color: "#fff" }}
              >
                Confirm Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
