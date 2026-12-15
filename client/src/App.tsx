import { useEffect, useState, type SubmitEvent } from "react";

interface User {
  id: string;
  username: string;
  email: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "signup">("login");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
    const body =
      mode === "signup" ? { username, email, password } : { email, password };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Something went wrong");
      return;
    }

    setUser(data.user);
    setUsername("");
    setEmail("");
    setPassword("");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    setUser(null);
  }

  if (loading) return <p>Loading...</p>;

  if (user) {
    return (
      <main style={{ maxWidth: 400, margin: "4rem auto", padding: "1rem" }}>
        <h1>SquadFold</h1>
        <p>
          {" "}
          Signed in as <strong>{user.username}</strong> <em>{user.email}</em>
        </p>
        <button type="button" onClick={handleLogout}>
          Log out
        </button>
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
