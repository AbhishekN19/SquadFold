import {
  Box,
  Button,
  Center,
  Container,
  Grid,
  GridItem,
  Heading,
  HStack,
  Input,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState, type SubmitEvent } from "react";
import DailyPuzzlePanel from "./components/DailyPuzzlePanel";
import Footer from "./components/Footer";
import FriendsPanel from "./components/FriendsPanel";
import GameRecommender from "./components/GameRecommender";
import HomeHero from "./components/HomeHero";
import Navbar, { type NavTab, type QuizMode } from "./components/Navbar";
import SquadActivity from "./components/SquadActivity";
import SteamCard from "./components/SteamCard";
import SteamFriendsList from "./components/SteamFriendsList";
import { useAuth } from "./features/auth";
import { primaryButtonProps, squadCardProps, squadInputProps } from "./theme";
import TwitchGamesPanel from "./components/TwitchHamesPanel";
function BrandHeader() {
  return (
    <HStack gap={2} align="center">
      <Heading
        size="2xl"
        fontWeight="700"
        letterSpacing="-0.03em"
        color="brand.text"
      >
        SQUAD
        <Box as="span" color="brand.cyan">
          FOLD
        </Box>
      </Heading>
      <Box
        w="8px"
        h="8px"
        borderRadius="full"
        bg="brand.gold"
        animation="pulseGlow"
      />
    </HStack>
  );
}

function AmbientBackdrop() {
  return (
    <>
      <Box
        position="fixed"
        top="-120px"
        left="-100px"
        w="360px"
        h="360px"
        borderRadius="full"
        bg="radial-gradient(circle, rgba(3,159,190,0.18) 0%, transparent 70%)"
        pointerEvents="none"
        animation="floatSlow"
      />
      <Box
        position="fixed"
        bottom="-140px"
        right="-100px"
        w="380px"
        h="380px"
        borderRadius="full"
        bg="radial-gradient(circle, rgba(244,175,27,0.14) 0%, transparent 70%)"
        pointerEvents="none"
        animation="floatSlow"
      />
    </>
  );
}

function TopAccentBar() {
  return (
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
  );
}

export default function App() {
  const { user, isLoading, isSubmitting, mode, error, setMode, login, signup } =
    useAuth();

  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [quizMode, setQuizMode] = useState<QuizMode>("global");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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
    }
  }

  function handleSelectQuiz(nextQuiz: QuizMode) {
    setQuizMode(nextQuiz);
    setActiveTab("quiz");
  }

  if (isLoading) {
    return (
      <Center minH="100vh" bg="brand.void">
        <AmbientBackdrop />
        <VStack gap={3}>
          <Spinner size="lg" color="brand.cyan" />
          <Text color="brand.muted" fontSize="sm" letterSpacing="0.08em">
            LOADING LOBBY...
          </Text>
        </VStack>
      </Center>
    );
  }

  if (user) {
    return (
      <Box
        minH="100vh"
        bg="brand.void"
        position="relative"
        display="flex"
        flexDirection="column"
      >
        <AmbientBackdrop />
        <Navbar
          activeTab={activeTab}
          quizMode={quizMode}
          onSelectTab={setActiveTab}
          onSelectQuiz={handleSelectQuiz}
        />

        <Container
          maxW="7xl"
          flex="1"
          w="100%"
          px={{ base: 4, md: 8 }}
          py={{ base: 6, md: 8 }}
          position="relative"
          zIndex={1}
        >
          {activeTab === "home" && <HomeHero onNavigate={setActiveTab} />}

          {activeTab === "quiz" &&
            (quizMode === "twitch" ? (
              <TwitchGamesPanel />
            ) : (
              <DailyPuzzlePanel
                quizMode={quizMode}
                onChangeQuizMode={setQuizMode}
              />
            ))}

          {activeTab === "activity" && (
            <VStack align="stretch" gap={6}>
              <SteamCard />
              <GameRecommender />
              <SquadActivity />
            </VStack>
          )}

          {activeTab === "friends" && (
            <Grid
              templateColumns={{ base: "1fr", lg: "1fr 1fr" }}
              gap={6}
              alignItems="start"
            >
              <GridItem minW={0}>
                <FriendsPanel />
              </GridItem>
              <GridItem minW={0}>
                <SteamFriendsList />
              </GridItem>
            </Grid>
          )}

          {activeTab === "feed" && (
            <Box {...squadCardProps} textAlign="center" py={14}>
              <Heading size="lg" mb={2} letterSpacing="0.04em">
                SQUAD{" "}
                <Box as="span" color="brand.gold">
                  FEED
                </Box>
              </Heading>
              <Text color="brand.muted" fontSize="sm" maxW="460px" mx="auto">
                Coming soon — an interactive feed of newly unlocked
                achievements, games your friends just started, and daily puzzle
                streaks.
              </Text>
            </Box>
          )}
        </Container>
        <Footer />
      </Box>
    );
  }

  return (
    <Center minH="100vh" bg="brand.void" px={4} position="relative">
      <AmbientBackdrop />
      <Container maxW="sm" p={0} position="relative" zIndex={1}>
        <Box {...squadCardProps}>
          <TopAccentBar />
          <VStack align="start" gap={1} mb={6}>
            <BrandHeader />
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
                ? "See what your squad is playing, watching, and beating today."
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
                {mode === "login" ? "ENTER LOBBY" : "JOIN SQUADFOLD"}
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
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
            >
              {mode === "login" ? "Create account" : "Log in"}
            </Button>
          </HStack>
        </Box>
      </Container>
    </Center>
  );
}
