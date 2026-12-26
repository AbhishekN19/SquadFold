import {
  Badge,
  Box,
  Button,
  Heading,
  HStack,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import {
  goldButtonProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
} from "../theme";

export default function QuizHubPage() {
  const navigate = useNavigate();

  return (
    <VStack align="stretch" gap={6}>
      <Box {...squadCardProps}>
        <VStack align="start" gap={2}>
          <Badge
            bg="rgba(3, 159, 190, 0.16)"
            color="brand.cyan"
            borderWidth="1px"
            borderColor="rgba(3, 159, 190, 0.4)"
            borderRadius="full"
            px={3}
            py={0.5}
            fontSize="xs"
          >
            GAME MODES &amp; CHALLENGES
          </Badge>
          <Heading size={{ base: "xl", md: "2xl" }}>
            CHOOSE YOUR{" "}
            <Box as="span" color="brand.gold">
              ARENA
            </Box>
          </Heading>
          <Text color="brand.muted" fontSize="sm" maxW="640px">
            Pick a solo or squad quiz, launch live Twitch chat games with your
            stream, or preview upcoming Party modes.
          </Text>
        </VStack>
      </Box>

      <SimpleGrid columns={{ base: 1, lg: 3 }} gap={6}>
        {/* Section 1: Quiz */}
        <Box
          {...squadCardProps}
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
        >
          <VStack align="start" gap={3}>
            <Badge
              bg="rgba(244, 175, 27, 0.16)"
              color="brand.gold"
              borderRadius="full"
              px={2.5}
              fontSize="xs"
            >
              QUIZ
            </Badge>
            <Heading size="lg">
              DAILY &amp; SQUAD{" "}
              <Box as="span" color="brand.gold">
                QUIZZES
              </Box>
            </Heading>
            <Text fontSize="sm" color="brand.muted">
              Race the clock in today&apos;s Global Daily Sprint or test how well
              you know your friends&apos; Steam libraries in Know Your Squad.
            </Text>
          </VStack>

          <VStack align="stretch" gap={2.5} mt={6}>
            <Button
              {...goldButtonProps}
              size="sm"
              onClick={() => navigate("/quiz/globalquiz")}
            >
              GLOBAL DAILY SPRINT
            </Button>
            <Button
              {...outlineButtonProps}
              size="sm"
              onClick={() => navigate("/quiz/squadquiz")}
            >
              KNOW YOUR SQUAD
            </Button>
          </VStack>
        </Box>

        {/* Section 2: Twitch */}
        <Box
          {...squadCardProps}
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
        >
          <VStack align="start" gap={3}>
            <Badge
              bg="rgba(168, 85, 247, 0.16)"
              color="#D8B4FE"
              borderRadius="full"
              px={2.5}
              fontSize="xs"
            >
              TWITCH
            </Badge>
            <Heading size="lg">
              TWITCH CHAT{" "}
              <Box as="span" color="brand.cyan">
                ARCADE
              </Box>
            </Heading>
            <Text fontSize="sm" color="brand.muted">
              Host live downtime games with your Twitch chat and track lifetime
              chatter MVP scores.
            </Text>
          </VStack>

          <VStack align="stretch" gap={2} mt={6}>
            <Button
              {...primaryButtonProps}
              size="sm"
              onClick={() => navigate("/quiz/twitch")}
            >
              OPEN TWITCH ARCADE
            </Button>
            <HStack gap={2} flexWrap="wrap">
              <Button
                {...outlineButtonProps}
                size="xs"
                flex="1"
                onClick={() => navigate("/quiz/twitch/tugofwar")}
              >
                Tug-of-War
              </Button>
              <Button
                {...outlineButtonProps}
                size="xs"
                flex="1"
                onClick={() => navigate("/quiz/twitch/higherlower")}
              >
                Higher/Lower
              </Button>
              <Button
                {...outlineButtonProps}
                size="xs"
                flex="1"
                onClick={() => navigate("/quiz/twitch/wordscramble")}
              >
                Scramble
              </Button>
            </HStack>
          </VStack>
        </Box>

        {/* Section 3: Party */}
        <Box
          {...squadCardProps}
          display="flex"
          flexDirection="column"
          justifyContent="space-between"
          borderColor="rgba(148, 163, 184, 0.25)"
        >
          <VStack align="start" gap={3}>
            <Badge
              bg="rgba(148, 163, 184, 0.16)"
              color="brand.muted"
              borderRadius="full"
              px={2.5}
              fontSize="xs"
            >
              PARTY · COMING SOON
            </Badge>
            <Heading size="lg">
              SQUAD{" "}
              <Box as="span" color="brand.gold">
                PARTY
              </Box>
            </Heading>
            <Text fontSize="sm" color="brand.muted">
              Drop-in multiplayer party lobbies for your squad — live rooms,
              shared rounds, and custom challenges are on the way.
            </Text>
          </VStack>

          <VStack align="stretch" gap={2.5} mt={6}>
            <Button
              {...outlineButtonProps}
              size="sm"
              onClick={() => navigate("/quiz/party")}
            >
              VIEW PARTY PREVIEW
            </Button>
          </VStack>
        </Box>
      </SimpleGrid>
    </VStack>
  );
}

export function PartyPlaceholderPage() {
  const navigate = useNavigate();

  return (
    <Box {...squadCardProps} textAlign="center" py={14}>
      <VStack gap={4} maxW="520px" mx="auto">
        <Badge
          bg="rgba(244, 175, 27, 0.16)"
          color="brand.gold"
          borderWidth="1px"
          borderColor="rgba(244, 175, 27, 0.4)"
          borderRadius="full"
          px={3}
          py={0.5}
          fontSize="xs"
        >
          COMING SOON
        </Badge>
        <Heading size="xl">
          SQUAD{" "}
          <Box as="span" color="brand.gold">
            PARTY
          </Box>
        </Heading>
        <Text color="brand.muted" fontSize="sm">
          Party mode will let your squad join a shared room code for real-time
          multiplayer rounds, head-to-head trivia, and custom party games.
        </Text>
        <HStack gap={3} pt={2}>
          <Button
            {...primaryButtonProps}
            size="sm"
            onClick={() => navigate("/quiz")}
          >
            BACK TO QUIZ HUB
          </Button>
          <Button
            {...goldButtonProps}
            size="sm"
            onClick={() => navigate("/quiz/globalquiz")}
          >
            PLAY GLOBAL SPRINT
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
}
