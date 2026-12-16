import { useState, type SubmitEvent } from "react";
import FriendsPanel from "./components/FriendsPanel";
import {
  useGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useSignupMutation,
} from "./store/api";

export default function App() {
  const { data, isLoading, isError } = useGetMeQuery();
  const [login] = useLoginMutation();
  const [signup] = useSignupMutation();
  const [logout] = useLogoutMutation();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const user = isError ? null : data?.user;

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    try {
      if (mode === "signup") {
        await signup({ username, email, password }).unwrap();
      } else {
        await login({ email, password }).unwrap();
      }
      setUsername("");
      setEmail("");
      setPassword("");
    } catch (err) {
      const message =
        (err as { data?: { error?: string } })?.data?.error ??
        "Something went wrong";
      setError(message);
    }
  }

  if (isLoading) return <p>Loading...</p>;

  if (user) {
    return (
      <main style={{ maxWidth: 480, margin: "4rem auto", padding: "1rem" }}>
        <h1>SquadFold</h1>
        <p>
          Signed in as <strong>{user.username}</strong> <em>({user.email})</em>
        </p>
        <button type="button" onClick={() => logout()}>
          Log out
        </button>

        <FriendsPanel />
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 400, margin: "4rem auto", padding: "1rem" }}>
      <h1>SquadFold</h1>
      <h2>{mode === "login" ? "Log in" : "Create an account"}</h2>
      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
      >
        {mode === "signup" && (
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password (min 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p style={{ color: "crimson", margin: 0 }}>{error}</p>}
        <button type="submit">{mode === "login" ? "Log in" : "Sign up"}</button>
      </form>
      <p style={{ marginTop: "1rem" }}>
        {mode === "login" ? "Need an account? " : "Already have an account? "}
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError("");
          }}
        >
          {mode === "login" ? "Sign up" : "Log in"}
        </button>
      </p>
    </main>
  );
}
