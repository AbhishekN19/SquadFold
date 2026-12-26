import {
  Box,
  Container,
  Grid,
  GridItem,
  Heading,
  Text,
  VStack,
} from "@chakra-ui/react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import AuthPage from "./components/AuthPage";
import DailyPuzzlePanel from "./components/DailyPuzzlePanel";
import Footer from "./components/Footer";
import FriendsPanel from "./components/FriendsPanel";
import GameRecommender from "./components/GameRecommender";
import { GuestFeaturePreview, GuestTriviaCard } from "./components/GuestViews";
import HomeHero from "./components/HomeHero";
import Navbar from "./components/Navbar";
import QuizHubPage, { PartyPlaceholderPage } from "./components/QuizHubPage";
import SquadActivity from "./components/SquadActivity";
import SteamCard from "./components/SteamCard";
import SteamFriendsList from "./components/SteamFriendsList";
import TwitchGamesPanel from "./components/TwitchHamesPanel";
import { useAuth } from "./features/auth";
import { squadCardProps } from "./theme";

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
        bg="radial-gradient(circle, rgba(3,159,190,0.22) 0%, transparent 70%)"
        pointerEvents="none"
        animation="floatSlow"
      />
      <Box
        position="fixed"
        bottom="-140px"
        right="-100px"
        w="400px"
        h="400px"
        borderRadius="full"
        bg="radial-gradient(circle, rgba(244,175,27,0.16) 0%, transparent 70%)"
        pointerEvents="none"
        animation="floatSlow"
      />
    </>
  );
}

export default function App() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const openAuthRoute = (mode: "login" | "signup") => {
    navigate(mode === "login" ? "/login" : "/signup");
  };

  return (
    <Box
      minH="100vh"
      bg="brand.void"
      position="relative"
      display="flex"
      flexDirection="column"
    >
      <AmbientBackdrop />
      <Navbar />

      <Container
        maxW="7xl"
        flex="1"
        w="100%"
        px={{ base: 4, md: 8 }}
        py={{ base: 6, md: 8 }}
        position="relative"
        zIndex={1}
      >
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomeHero />} />
          <Route path="/login" element={<AuthPage initialMode="login" />} />
          <Route path="/signup" element={<AuthPage initialMode="signup" />} />

          <Route path="/quiz" element={<QuizHubPage />} />
          <Route
            path="/quiz/globalquiz"
            element={
              user ? (
                <DailyPuzzlePanel
                  quizMode="global"
                  onChangeQuizMode={(mode) =>
                    navigate(
                      mode === "squad" ? "/quiz/squadquiz" : "/quiz/globalquiz",
                    )
                  }
                />
              ) : (
                <GuestTriviaCard onOpenAuth={openAuthRoute} />
              )
            }
          />
          <Route
            path="/quiz/squadquiz"
            element={
              user ? (
                <DailyPuzzlePanel
                  quizMode="squad"
                  onChangeQuizMode={(mode) =>
                    navigate(
                      mode === "squad" ? "/quiz/squadquiz" : "/quiz/globalquiz",
                    )
                  }
                />
              ) : (
                <GuestFeaturePreview
                  badge="PERSONALIZED SQUAD QUIZ"
                  title="KNOW YOUR"
                  accent="SQUAD"
                  description="Test how well you know your friends' gaming habits with blurred Steam banner reveals and playtime trivia built from your squad's real Steam libraries."
                  highlights={[
                    "Blurred Steam artwork guessing challenges",
                    "Playtime trivia from your friends' libraries",
                    "Squad-only leaderboard & banter",
                  ]}
                  primaryLabel="LOG IN TO PLAY WITH SQUAD"
                  onOpenAuth={openAuthRoute}
                  onTryDemo={() => navigate("/quiz/globalquiz")}
                />
              )
            }
          />

          <Route
            path="/quiz/twitch"
            element={
              user ? (
                <TwitchGamesPanel />
              ) : (
                <GuestFeaturePreview
                  badge="TWITCH CHAT ARCADE"
                  title="LIVE TWITCH"
                  accent="CHAT GAMES"
                  description="Connect your Twitch channel to run interactive downtime games right with your chat: Chat Tug-of-War, Higher or Lower (Live Steam Players), and Word Scramble with lifetime chatter leaderboards."
                  highlights={[
                    "Category Tug-of-War with Datamuse verification",
                    "Higher or Lower using live Steam player counts",
                    "Word Scramble & persistent chatter MVP scores",
                  ]}
                  primaryLabel="LOG IN TO CONNECT TWITCH"
                  onOpenAuth={openAuthRoute}
                  onTryDemo={() => navigate("/quiz/globalquiz")}
                />
              )
            }
          />
          <Route
            path="/quiz/twitch/tugofwar"
            element={
              user ? (
                <TwitchGamesPanel activeGameSlug="tugofwar" />
              ) : (
                <Navigate to="/quiz/twitch" replace />
              )
            }
          />
          <Route
            path="/quiz/twitch/higherlower"
            element={
              user ? (
                <TwitchGamesPanel activeGameSlug="higherlower" />
              ) : (
                <Navigate to="/quiz/twitch" replace />
              )
            }
          />
          <Route
            path="/quiz/twitch/wordscramble"
            element={
              user ? (
                <TwitchGamesPanel activeGameSlug="wordscramble" />
              ) : (
                <Navigate to="/quiz/twitch" replace />
              )
            }
          />
          <Route path="/quiz/party" element={<PartyPlaceholderPage />} />

          <Route
            path="/activity"
            element={
              user ? (
                <VStack align="stretch" gap={6}>
                  <SteamCard />
                  <GameRecommender />
                  <SquadActivity />
                </VStack>
              ) : (
                <GuestFeaturePreview
                  badge="STEAM ACTIVITY & RECOMMENDER"
                  title="TRACK PLAYTIME &"
                  accent="FIND YOUR NEXT GAME"
                  description="Link your Steam account to visualize weekly & all-time squad playtime in interactive D3 bubbles, compare achievements, and roll random picks from your unplayed backlog."
                  highlights={[
                    "Interactive D3 Steam playtime bubble chart",
                    "Squad achievement unlock comparisons",
                    "Library Recommender for untouched or classic games",
                  ]}
                  primaryLabel="LOG IN & LINK STEAM"
                  onOpenAuth={openAuthRoute}
                  onTryDemo={() => navigate("/quiz/globalquiz")}
                />
              )
            }
          />

          <Route
            path="/friends"
            element={
              user ? (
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
              ) : (
                <GuestFeaturePreview
                  badge="SQUAD & STEAM FRIENDS"
                  title="BUILD YOUR"
                  accent="GAMING SQUAD"
                  description="Send squad invites by gamertag, see which of your Steam friends are online or in-game right now, and unlock personalized Know Your Squad quizzes."
                  highlights={[
                    "Recruit friends directly from leaderboards",
                    "Paginated Steam friends list sorted by online status",
                    "SquadFold member badges & quick invites",
                  ]}
                  primaryLabel="LOG IN TO MANAGE SQUAD"
                  onOpenAuth={openAuthRoute}
                  onTryDemo={() => navigate("/quiz/globalquiz")}
                />
              )
            }
          />

          <Route
            path="/feed"
            element={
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
            }
          />

          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </Container>
      <Footer />
    </Box>
  );
}
