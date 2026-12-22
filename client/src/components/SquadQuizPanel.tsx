import {
  Badge,
  Box,
  Button,
  Grid,
  GridItem,
  Heading,
  HStack,
  Image,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { useChallenge, type LeaderboardEntry } from "../features/challenge";
import {
  goldButtonProps,
  listRowProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
} from "../theme";

function SquadLeaderboard({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <Box {...squadCardProps}>
      <Heading
        size="md"
        letterSpacing="0.04em"
        textTransform="uppercase"
        mb={3}
      >
        Squad{" "}
        <Box as="span" color="brand.gold">
          Leaderboard
        </Box>
      </Heading>

      {entries.length === 0 ? (
        <Text color="brand.muted" fontSize="sm">
          No squadmates have played today&apos;s quiz yet!
        </Text>
      ) : (
        <VStack align="stretch" gap={2}>
          {entries.map((entry, idx) => (
            <HStack
              key={entry.userId}
              {...listRowProps}
              justify="space-between"
            >
              <HStack gap={3} minW={0}>
                <Text
                  fontWeight="700"
                  fontSize="sm"
                  color={idx === 0 ? "brand.gold" : "brand.muted"}
                  w="24px"
                >
                  #{idx + 1}
                </Text>
                <Box minW={0}>
                  <Text fontWeight="700" fontSize="sm" truncate>
                    {entry.username}
                    {entry.friendshipStatus === "self" && (
                      <Box as="span" color="brand.cyan" fontSize="xs" ml={1.5}>
                        (You)
                      </Box>
                    )}
                  </Text>
                  <Text fontSize="xs" color="brand.muted">
                    {entry.correctCount}/{entry.totalQuestions} ·{" "}
                    {(entry.durationMs / 1000).toFixed(1)}s
                  </Text>
                </Box>
              </HStack>

              <Badge
                bg="rgba(244, 175, 27, 0.16)"
                color="brand.gold"
                borderRadius="full"
                px={2.5}
                fontWeight="700"
              >
                {entry.score} pts
              </Badge>
            </HStack>
          ))}
        </VStack>
      )}
    </Box>
  );
}

export default function SquadQuizPanel() {
  const {
    squadChallenge,
    isLoadingSquad,
    isSubmittingSquad,
    squadError,
    submitSquadAnswers,
  } = useChallenge();

  const [selected, setSelected] = useState<(number | null)[]>([]);
  const [started, setStarted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const startedAtRef = useRef<number | null>(null);

  const isUnlocked = Boolean(squadChallenge && squadChallenge.unlocked);
  const hasSubmitted = Boolean(
    squadChallenge && squadChallenge.unlocked && squadChallenge.submission,
  );

  useEffect(() => {
    if (!started || !isUnlocked || hasSubmitted) return;
    const id = setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [started, isUnlocked, hasSubmitted]);

  if (isLoadingSquad) return <Spinner size="lg" color="brand.cyan" />;
  if (!squadChallenge) {
    return <Text color="#FF5C77">Could not load squad challenge.</Text>;
  }

  if (!squadChallenge.unlocked) {
    return (
      <Box {...squadCardProps} textAlign="center" py={10}>
        <Heading size="md" mb={2} letterSpacing="0.04em">
          KNOW YOUR{" "}
          <Box as="span" color="brand.gold">
            SQUAD
          </Box>
        </Heading>
        <Text color="brand.muted" fontSize="sm" maxW="440px" mx="auto">
          {squadChallenge.reason === "need_friends"
            ? `Recruit at least ${squadChallenge.requiredFriends} friends (${squadChallenge.friendCount}/${squadChallenge.requiredFriends} right now) to unlock personalized quizzes about your squad!`
            : "Link Steam and sync playtime for your squad in the Steam Activity tab so we can generate your personalized quiz!"}
        </Text>
      </Box>
    );
  }

  const answers =
    selected.length === squadChallenge.questions.length
      ? selected
      : Array(squadChallenge.questions.length).fill(null);
  const allAnswered = answers.every((a) => a !== null);

  function pickOption(qIdx: number, optIdx: number) {
    const next = [...answers];
    next[qIdx] = optIdx;
    setSelected(next);
  }

  function handleStart() {
    startedAtRef.current = Date.now();
    setElapsedSec(0);
    setStarted(true);
  }

  async function handleSubmit() {
    if (!allAnswered) return;
    const durationMs = Math.max(
      1000,
      Date.now() - (startedAtRef.current ?? Date.now()),
    );
    await submitSquadAnswers(answers as number[], durationMs);
  }

  const sub = squadChallenge.submission;

  return (
    <Grid
      templateColumns={{ base: "1fr", lg: "1.15fr 1fr" }}
      gap={6}
      alignItems="start"
    >
      <GridItem minW={0}>
        <Box {...squadCardProps}>
          <HStack justify="space-between" flexWrap="wrap" gap={2} mb={4}>
            <Box>
              <Heading
                size="md"
                letterSpacing="0.04em"
                textTransform="uppercase"
              >
                Know Your{" "}
                <Box as="span" color="brand.gold">
                  Squad
                </Box>
              </Heading>
              <Text fontSize="xs" color="brand.muted">
                {squadChallenge.date} (UTC)
              </Text>
            </Box>

            {!sub && started && (
              <Badge
                bg="rgba(3, 159, 190, 0.16)"
                color="brand.cyan"
                borderWidth="1px"
                borderColor="brand.cyan"
                borderRadius="full"
                px={3}
                py={1}
                fontSize="xs"
                fontWeight="700"
              >
                ⏱ {elapsedSec}s
              </Badge>
            )}
          </HStack>

          {!sub && !started ? (
            <Box
              p={6}
              bg="brand.void"
              borderRadius="lg"
              borderWidth="1px"
              borderColor="rgba(244, 175, 27, 0.3)"
              textAlign="center"
            >
              <Heading size="sm" mb={2}>
                HOW WELL DO YOU KNOW YOUR FRIENDS?
              </Heading>
              <Text color="brand.muted" fontSize="sm" mb={5}>
                Blurred Steam banners &amp; squad playtime trivia generated from
                your friend circle. Timer starts on click!
              </Text>
              <Button {...goldButtonProps} onClick={handleStart}>
                START SQUAD QUIZ
              </Button>
            </Box>
          ) : (
            <>
              {sub && (
                <Box
                  p={4}
                  mb={5}
                  bg="brand.void"
                  borderRadius="lg"
                  borderWidth="1px"
                  borderColor="brand.gold"
                >
                  <Text
                    fontWeight="700"
                    color="brand.gold"
                    fontSize="sm"
                    mb={1.5}
                  >
                    &ldquo;{sub.verdict}&rdquo;
                  </Text>
                  <HStack justify="space-between" flexWrap="wrap" gap={2}>
                    <Text fontWeight="700" color="brand.cyan" fontSize="md">
                      {sub.score} PTS
                    </Text>
                    <Text fontSize="sm" color="brand.muted" fontWeight="600">
                      {sub.correctCount} / {sub.totalQuestions} Correct ·{" "}
                      {(sub.durationMs / 1000).toFixed(1)}s
                    </Text>
                  </HStack>
                </Box>
              )}

              <VStack align="stretch" gap={5}>
                {squadChallenge.questions.map((q, qIdx) => {
                  const userPick = sub ? sub.answers[qIdx] : answers[qIdx];
                  return (
                    <Box
                      key={qIdx}
                      p={4}
                      bg="brand.void"
                      borderRadius="lg"
                      borderWidth="1px"
                      borderColor="rgba(148, 163, 184, 0.16)"
                    >
                      <Text fontWeight="600" fontSize="sm" mb={3}>
                        <Box as="span" color="brand.gold" mr={2}>
                          Q{qIdx + 1}.
                        </Box>
                        {q.prompt}
                      </Text>

                      {q.imageUrl && (
                        <Box
                          mb={3}
                          borderRadius="md"
                          overflow="hidden"
                          borderWidth="1px"
                          borderColor="rgba(3, 159, 190, 0.3)"
                        >
                          <Image
                            src={q.imageUrl}
                            alt="Mystery Steam Game"
                            w="100%"
                            maxH="180px"
                            objectFit="cover"
                            filter={sub ? "blur(0px)" : "blur(14px)"}
                            transform={sub ? "scale(1)" : "scale(1.08)"}
                            transition="all 0.5s ease"
                          />
                        </Box>
                      )}

                      <VStack align="stretch" gap={2}>
                        {q.options.map((opt, optIdx) => {
                          const isSelected = userPick === optIdx;
                          const isCorrect = sub && q.correctIndex === optIdx;
                          const isWrongPick =
                            sub && isSelected && q.correctIndex !== optIdx;

                          const btnProps = sub
                            ? isCorrect
                              ? primaryButtonProps
                              : isWrongPick
                                ? {
                                    bg: "#E11D48",
                                    color: "white",
                                    borderRadius: "lg",
                                  }
                                : outlineButtonProps
                            : isSelected
                              ? primaryButtonProps
                              : outlineButtonProps;

                          return (
                            <Button
                              key={optIdx}
                              {...btnProps}
                              size="sm"
                              justifyContent="flex-start"
                              whiteSpace="normal"
                              h="auto"
                              py={2.5}
                              px={3}
                              textAlign="left"
                              disabled={Boolean(sub)}
                              onClick={() => pickOption(qIdx, optIdx)}
                            >
                              {opt}
                            </Button>
                          );
                        })}
                      </VStack>
                    </Box>
                  );
                })}
              </VStack>

              {squadError && (
                <Text color="#FF5C77" fontSize="sm" mt={3}>
                  {squadError}
                </Text>
              )}

              {!sub && (
                <Button
                  {...goldButtonProps}
                  w="100%"
                  mt={5}
                  loading={isSubmittingSquad}
                  disabled={!allAnswered}
                  onClick={handleSubmit}
                >
                  LOCK IN ANSWERS
                </Button>
              )}
            </>
          )}
        </Box>
      </GridItem>

      <GridItem minW={0}>
        <SquadLeaderboard entries={squadChallenge.squadLeaderboard} />
      </GridItem>
    </Grid>
  );
}
