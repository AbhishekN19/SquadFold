import {
  Badge,
  Box,
  Button,
  Heading,
  HStack,
  Image,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { useAuth } from "../features/auth";
import { useChallenge } from "../features/challenge";
import { useFriends } from "../features/friends";
import { useSteam } from "../features/steam";
import {
  goldButtonProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
} from "../theme";
import type { NavTab, QuizMode } from "./Navbar";

const FALLBACK_APP_IDS = [230410, 1245620, 730, 367520, 1145360];

interface HomeHeroProps {
  onNavigate: (tab: NavTab) => void;
  onSelectQuiz: (mode: QuizMode) => void;
  onOpenAuth: (mode: "login" | "signup") => void;
}

export default function HomeHero({
  onNavigate,
  onSelectQuiz,
  onOpenAuth,
}: HomeHeroProps) {
  const { user } = useAuth();
  const { challenge } = useChallenge();
  const { friends } = useFriends();
  const { isLinked, linkSteam, squadActivity } = useSteam();

  const [fallbackAppId] = useState(
    () => FALLBACK_APP_IDS[Math.floor(Math.random() * FALLBACK_APP_IDS.length)],
  );

  const syncedApps = squadActivity.flatMap((m) => m.games.map((g) => g.appId));
  const bgAppId =
    syncedApps.length > 0
      ? syncedApps[fallbackAppId % syncedApps.length]
      : fallbackAppId;

  const bgImageUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${bgAppId}/library_hero.jpg`;
  const fallbackHeaderUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${bgAppId}/header.jpg`;

  return (
    <VStack align="stretch" gap={6}>
      <Box
        {...squadCardProps}
        p={{ base: 6, md: 12 }}
        minH={{ base: "340px", md: "420px" }}
        display="flex"
        alignItems="center"
      >
        <Image
          src={bgImageUrl}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = fallbackHeaderUrl;
          }}
          alt=""
          position="absolute"
          inset={0}
          w="100%"
          h="100%"
          objectFit="cover"
          opacity={0.22}
          pointerEvents="none"
          transform="scale(1.03)"
        />
        <Box
          position="absolute"
          inset={0}
          bgGradient="to-r"
          gradientFrom="rgba(0,0,0,0.94)"
          gradientVia="rgba(0,0,0,0.72)"
          gradientTo="rgba(0,0,0,0.45)"
          pointerEvents="none"
        />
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

        <VStack
          align="start"
          gap={4}
          maxW="640px"
          position="relative"
          zIndex={1}
        >
          <Badge
            bg="rgba(244, 175, 27, 0.16)"
            color="brand.gold"
            borderWidth="1px"
            borderColor="brand.gold"
            borderRadius="full"
            px={3}
            py={1}
            fontSize="xs"
            fontWeight="700"
            letterSpacing="0.1em"
          >
            SQUADFOLD · GAMING HANGOUT
          </Badge>

          <Heading
            size={{ base: "2xl", md: "4xl" }}
            lineHeight="1.1"
            letterSpacing="-0.02em"
          >
            DROP IN. TRACK YOUR{" "}
            <Box as="span" color="brand.cyan">
              SQUAD
            </Box>
            . OWN THE{" "}
            <Box as="span" color="brand.gold">
              LEADERBOARD
            </Box>
            .
          </Heading>

          <Text color="brand.muted" fontSize={{ base: "sm", md: "md" }}>
            SquadFold brings your gaming crew into one hub: compete in daily
            trivia sprints, test how well you actually know your friends&apos;
            Steam libraries, and explore weekly playtime &amp; achievements
            together.
          </Text>

          <HStack gap={3} pt={2} flexWrap="wrap">
            <Button
              {...goldButtonProps}
              size="md"
              onClick={() => onNavigate("quiz")}
            >
              PLAY TODAY&apos;S QUIZ
            </Button>
            <Button
              {...primaryButtonProps}
              size="md"
              onClick={() => {
                if (!user) onOpenAuth("login");
                else if (isLinked) onNavigate("activity");
                else linkSteam();
              }}
            >
              {user && isLinked ? "STEAM LINKED ✓" : "LINK STEAM"}
            </Button>
            <Button
              {...outlineButtonProps}
              size="md"
              borderColor="rgba(168, 85, 247, 0.55)"
              color="#D8B4FE"
              _hover={{
                bg: "rgba(168, 85, 247, 0.14)",
                borderColor: "#A855F7",
                color: "#F3E8FF",
              }}
              onClick={() => {
                if (!user) onOpenAuth("login");
                else onSelectQuiz("twitch");
              }}
            >
              CONNECT TWITCH
            </Button>
            <Button
              {...outlineButtonProps}
              size="md"
              onClick={() => onNavigate("activity")}
            >
              MY ACTIVITY
            </Button>
            <Button
              {...outlineButtonProps}
              size="md"
              onClick={() => onNavigate("friends")}
            >
              SQUAD &amp; FRIENDS
            </Button>
          </HStack>
        </VStack>
      </Box>

      <SimpleGrid columns={{ base: 1, sm: 3 }} gap={4}>
        <Box
          {...squadCardProps}
          p={5}
          cursor="pointer"
          _hover={{ borderColor: "brand.gold" }}
          onClick={() => onNavigate("quiz")}
        >
          <Text fontSize="xs" color="brand.muted" letterSpacing="0.08em">
            {user ? "DAILY STREAK" : "GUEST TRIVIA"}
          </Text>
          <Heading size="xl" color="brand.gold" mt={1}>
            {user ? `🔥 ${challenge?.streak ?? 0} DAYS` : "PLAY NOW"}
          </Heading>
          <Text fontSize="xs" color="brand.muted" mt={1}>
            {user
              ? challenge?.submission
                ? "Today's sprint completed!"
                : "Today's sprint is waiting →"
              : "Try 3 gaming trivia questions without logging in →"}
          </Text>
        </Box>

        <Box
          {...squadCardProps}
          p={5}
          cursor="pointer"
          _hover={{ borderColor: "brand.cyan" }}
          onClick={() => (user ? onNavigate("friends") : onOpenAuth("signup"))}
        >
          <Text fontSize="xs" color="brand.muted" letterSpacing="0.08em">
            ACTIVE SQUAD
          </Text>
          <Heading size="xl" color="brand.cyan" mt={1}>
            {user ? `${friends.length} FRIENDS` : "BUILD SQUAD"}
          </Heading>
          <Text fontSize="xs" color="brand.muted" mt={1}>
            {user
              ? friends.length >= 2
                ? "Squad Quiz unlocked! →"
                : "Add 2+ friends to unlock Squad Quiz →"
              : "Sign up free to add friends & compare stats →"}
          </Text>
        </Box>

        <Box
          {...squadCardProps}
          p={5}
          cursor="pointer"
          _hover={{ borderColor: "brand.cyan" }}
          onClick={() => {
            if (!user) onOpenAuth("login");
            else if (isLinked) onNavigate("activity");
            else linkSteam();
          }}
        >
          <Text fontSize="xs" color="brand.muted" letterSpacing="0.08em">
            STEAM STATUS
          </Text>
          <Heading
            size="xl"
            color={user && isLinked ? "brand.cyan" : "brand.muted"}
            mt={1}
          >
            {user && isLinked ? "LINKED" : "UNLINKED"}
          </Heading>
          <Text fontSize="xs" color="brand.muted" mt={1}>
            {user
              ? isLinked
                ? "Playtime, achievements & recommender ready →"
                : "Click to link your Steam account →"
              : "Sign in to link Steam & get library picks →"}
          </Text>
        </Box>
      </SimpleGrid>
    </VStack>
  );
}
