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
import { useState } from "react";
import {
  goldButtonProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
} from "../theme";

interface GuestQuestion {
  prompt: string;
  options: string[];
  answerIndex: number;
}

const GUEST_QUESTIONS: GuestQuestion[] = [
  {
    prompt: "Which Valve game holds the record as Steam's most-played FPS?",
    options: [
      "Team Fortress 2",
      "Counter-Strike 2",
      "Left 4 Dead 2",
      "Half-Life 2",
    ],
    answerIndex: 1,
  },
  {
    prompt:
      "In Warframe, what are the biomechanical suits controlled by Tenno called?",
    options: ["Titans", "Warframes", "Javelins", "Exos"],
    answerIndex: 1,
  },
  {
    prompt:
      "Which indie farming RPG was created solo by Eric Barone (ConcernedApe)?",
    options: ["Terraria", "Hollow Knight", "Stardew Valley", "Hades"],
    answerIndex: 2,
  },
];

interface GuestAuthProps {
  onOpenAuth: (mode: "login" | "signup") => void;
}

export function GuestTriviaCard({ onOpenAuth }: GuestAuthProps) {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = GUEST_QUESTIONS[index];

  function handleSelect(optIdx: number) {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === current.answerIndex) {
      setScore((s) => s + 1);
    }
  }

  function handleNext() {
    if (index + 1 >= GUEST_QUESTIONS.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  }

  function handleReset() {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
    setStarted(true);
  }

  return (
    <Box {...squadCardProps}>
      <VStack align="stretch" gap={4}>
        <HStack justify="space-between" flexWrap="wrap" gap={2}>
          <Box>
            <HStack gap={2} mb={1}>
              <Heading size="md" letterSpacing="0.04em">
                GLOBAL DAILY{" "}
                <Box as="span" color="brand.gold">
                  SPRINT
                </Box>
              </Heading>
              <Badge
                bg="rgba(3, 159, 190, 0.16)"
                color="brand.cyan"
                borderRadius="full"
                px={2.5}
                fontSize="xs"
              >
                GUEST DEMO
              </Badge>
            </HStack>
            <Text fontSize="sm" color="brand.muted">
              Try a 3-question gaming sprint right now — sign in anytime to save
              streaks and join the Global &amp; Squad leaderboards.
            </Text>
          </Box>

          <Button
            {...outlineButtonProps}
            size="xs"
            onClick={() => onOpenAuth("login")}
          >
            LOG IN FOR LEADERBOARD
          </Button>
        </HStack>

        {!started ? (
          <HStack gap={3} pt={2} flexWrap="wrap">
            <Button
              {...goldButtonProps}
              size="md"
              onClick={() => setStarted(true)}
            >
              START GUEST SPRINT
            </Button>
            <Button
              {...primaryButtonProps}
              size="md"
              onClick={() => onOpenAuth("signup")}
            >
              SIGN UP TO SAVE STREAKS
            </Button>
          </HStack>
        ) : finished ? (
          <Box
            p={5}
            borderRadius="xl"
            borderWidth="1px"
            borderColor="rgba(244, 175, 27, 0.4)"
            bg="rgba(244, 175, 27, 0.08)"
          >
            <Heading size="lg" color="brand.gold">
              Score: {score} / {GUEST_QUESTIONS.length}
            </Heading>
            <Text fontSize="sm" color="brand.muted" mt={1}>
              Create a free account to play fresh daily trivia, build streaks,
              and challenge your friends!
            </Text>
            <HStack gap={3} mt={4} flexWrap="wrap">
              <Button {...goldButtonProps} size="sm" onClick={handleReset}>
                PLAY AGAIN
              </Button>
              <Button
                {...primaryButtonProps}
                size="sm"
                onClick={() => onOpenAuth("signup")}
              >
                JOIN SQUADFOLD
              </Button>
            </HStack>
          </Box>
        ) : (
          <VStack align="stretch" gap={3}>
            <Text fontSize="xs" color="brand.cyan" fontWeight="700">
              QUESTION {index + 1} OF {GUEST_QUESTIONS.length}
            </Text>
            <Text fontSize="md" fontWeight="700" color="brand.text">
              {current.prompt}
            </Text>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
              {current.options.map((opt, idx) => {
                const isChosen = selected === idx;
                const isCorrect = idx === current.answerIndex;
                let borderColor = "brand.border";
                let bg = "rgba(10, 14, 20, 0.75)";
                if (selected !== null) {
                  if (isCorrect) {
                    borderColor = "#22C55E";
                    bg = "rgba(34, 197, 94, 0.16)";
                  } else if (isChosen) {
                    borderColor = "#FF5C77";
                    bg = "rgba(255, 92, 119, 0.16)";
                  }
                }
                return (
                  <Button
                    key={opt}
                    variant="outline"
                    justifyContent="flex-start"
                    h="auto"
                    py={3}
                    px={4}
                    borderRadius="lg"
                    borderColor={borderColor}
                    bg={bg}
                    color="brand.text"
                    _hover={
                      selected === null
                        ? { borderColor: "brand.cyan", bg: "brand.surfaceHover" }
                        : undefined
                    }
                    onClick={() => handleSelect(idx)}
                  >
                    {opt}
                  </Button>
                );
              })}
            </SimpleGrid>

            {selected !== null && (
              <HStack justify="space-between" pt={1}>
                <Text
                  fontSize="sm"
                  fontWeight="600"
                  color={
                    selected === current.answerIndex ? "#22C55E" : "#FF5C77"
                  }
                >
                  {selected === current.answerIndex
                    ? "Correct!"
                    : `Answer: ${current.options[current.answerIndex]}`}
                </Text>
                <Button {...goldButtonProps} size="sm" onClick={handleNext}>
                  {index + 1 >= GUEST_QUESTIONS.length
                    ? "SEE SCORE"
                    : "NEXT QUESTION"}
                </Button>
              </HStack>
            )}
          </VStack>
        )}
      </VStack>
    </Box>
  );
}

interface GuestFeaturePreviewProps extends GuestAuthProps {
  title: string;
  accent: string;
  badge: string;
  description: string;
  highlights: string[];
  primaryLabel: string;
  onTryDemo?: () => void;
}

export function GuestFeaturePreview({
  title,
  accent,
  badge,
  description,
  highlights,
  primaryLabel,
  onOpenAuth,
  onTryDemo,
}: GuestFeaturePreviewProps) {
  return (
    <Box {...squadCardProps}>
      <VStack align="start" gap={4}>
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
          {badge}
        </Badge>

        <Heading size="xl">
          {title}{" "}
          <Box as="span" color="brand.gold">
            {accent}
          </Box>
        </Heading>

        <Text color="brand.muted" fontSize="sm" maxW="620px">
          {description}
        </Text>

        <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3} w="100%">
          {highlights.map((item) => (
            <Box
              key={item}
              p={3.5}
              borderRadius="lg"
              borderWidth="1px"
              borderColor="brand.border"
              bg="rgba(10, 14, 20, 0.7)"
            >
              <Text fontSize="xs" color="brand.text" fontWeight="600">
                {item}
              </Text>
            </Box>
          ))}
        </SimpleGrid>

        <HStack gap={3} pt={1} flexWrap="wrap">
          <Button
            {...goldButtonProps}
            size="md"
            onClick={() => onOpenAuth("login")}
          >
            {primaryLabel}
          </Button>
          <Button
            {...primaryButtonProps}
            size="md"
            onClick={() => onOpenAuth("signup")}
          >
            CREATE FREE ACCOUNT
          </Button>
          {onTryDemo && (
            <Button {...outlineButtonProps} size="md" onClick={onTryDemo}>
              TRY GUEST TRIVIA
            </Button>
          )}
        </HStack>
      </VStack>
    </Box>
  );
}
