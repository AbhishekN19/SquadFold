import {
  Box,
  Button,
  Center,
  Container,
  Heading,
  HStack,
  Input,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState, type SubmitEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth";
import { primaryButtonProps, squadCardProps, squadInputProps } from "../theme";

interface AuthPageProps {
  initialMode: "login" | "signup";
}

export default function AuthPage({ initialMode }: AuthPageProps) {
  const { user, login, signup, isSubmitting, error } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (user) {
    return <Navigate to="/home" replace />;
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const ok =
      mode === "signup"
        ? await signup({ username, email, password })
        : await login({ email, password });

    if (ok) {
      setUsername("");
      setEmail("");
      setPassword("");
      navigate("/home", { replace: true });
    }
  }

  return (
    <Center py={{ base: 6, md: 12 }}>
      <Container maxW="sm" p={0}>
        <Box {...squadCardProps} position="relative" overflow="hidden">
          <Box
            position="absolute"
            top={0}
            left={0}
            right={0}
            h="3px"
            bgGradient="to-r"
            gradientFrom="brand.cyan"
            gradientVia="brand.gold"
            gradientTo="brand.cyan"
            backgroundSize="200% 100%"
            animation="shimmerBar"
          />
          <VStack align="start" gap={1} mb={6}>
            <Heading size="xl" letterSpacing="-0.02em">
              {mode === "login" ? "ENTER " : "JOIN "}
              <Box as="span" color="brand.cyan">
                SQUADFOLD
              </Box>
            </Heading>
            <Text
              fontSize="xs"
              fontWeight="700"
              letterSpacing="0.14em"
              color="brand.gold"
            >
              {mode === "login" ? "DROP IN. SYNC UP." : "CLAIM YOUR GAMERTAG."}
            </Text>
            <Text color="brand.muted" fontSize="sm">
              {mode === "login"
                ? "Sign in to sync Steam, track your squad, and host Twitch chat games."
                : "Create your account and link up with your crew."}
            </Text>
          </VStack>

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

          <HStack mt={5} gap={1.5} justify="center">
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
              onClick={() => {
                const next = mode === "login" ? "signup" : "login";
                setMode(next);
                navigate(next === "login" ? "/login" : "/signup");
              }}
            >
              {mode === "login" ? "Create account" : "Log in"}
            </Button>
          </HStack>
        </Box>
      </Container>
    </Center>
  );
}
