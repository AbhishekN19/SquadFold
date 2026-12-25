import { Button, HStack, Input, Text, VStack } from "@chakra-ui/react";
import { useState, type SubmitEvent } from "react";
import { useAuth } from "../features/auth";
import { primaryButtonProps, squadInputProps } from "../theme";
import SquadModal from "./SquadModal";

interface AuthModalProps {
  open: boolean;
  initialMode?: "login" | "signup";
  onClose: () => void;
}

export default function AuthModal({
  open,
  initialMode = "login",
  onClose,
}: AuthModalProps) {
  const { login, signup, isSubmitting, error } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    const ok =
      mode === "signup"
        ? await signup({ username, email, password })
        : await login({ email, password });

    if (ok) {
      setUsername("");
      setEmail("");
      setPassword("");
      onClose();
    }
  }

  return (
    <SquadModal
      open={open}
      onClose={onClose}
      title={mode === "login" ? "ENTER LOBBY" : "JOIN SQUADFOLD"}
      borderColor="rgba(3, 159, 190, 0.45)"
    >
      <VStack align="stretch" gap={4}>
        <Text color="brand.muted" fontSize="sm">
          {mode === "login"
            ? "Sign in to sync Steam, track your squad, save streaks, and host Twitch chat games."
            : "Create your SquadFold account and link up with your crew."}
        </Text>

        <form onSubmit={handleSubmit}>
          <VStack gap={3} align="stretch">
            {mode === "signup" && (
              <Input
                {...squadInputProps}
                type="text"
                placeholder="Gamertag / Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            )}
            <Input
              {...squadInputProps}
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              {...squadInputProps}
              type="password"
              placeholder="Password (min 8 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && (
              <Text color="#FF5C77" fontSize="sm" fontWeight="500">
                {error}
              </Text>
            )}

            <Button
              {...primaryButtonProps}
              type="submit"
              loading={isSubmitting}
              mt={1}
            >
              {mode === "login" ? "ENTER LOBBY" : "CREATE ACCOUNT"}
            </Button>
          </VStack>
        </form>

        <HStack gap={1.5} justify="center" pb={1}>
          <Text fontSize="sm" color="brand.muted">
            {mode === "login" ? "New to the squad?" : "Already enlisted?"}
          </Text>
          <Button
            variant="plain"
            size="sm"
            color="brand.gold"
            fontWeight="700"
            p={0}
            _hover={{ textDecoration: "underline", color: "#FFBE33" }}
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
          >
            {mode === "login" ? "Create account" : "Log in"}
          </Button>
        </HStack>
      </VStack>
    </SquadModal>
  );
}
