import {
  Badge,
  Box,
  Button,
  Grid,
  GridItem,
  Heading,
  HStack,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { useChallenge, type LeaderboardEntry } from "../features/challenge";
import { useFriends } from "../features/friends";
import {
  goldButtonProps,
  listRowProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
} from "../theme";
import SquadQuizPanel from "./SquadQuizPanel";

function LeaderboardTable({
  title,
  accent,
  entries,
  showRecruit,
  onRecruit,
}: {
  title: string;
  accent: string;
  entries: LeaderboardEntry[];
  showRecruit?: boolean;
  onRecruit?: (username: string) => void;
}) {
  return (
    <Box {...squadCardProps}>
      <Heading
        size="md"
        letterSpacing="0.04em"
        textTransform="uppercase"
        mb={3}
      >
        {title}{" "}
        <Box as="span" color={accent}>
          Leaderboard
        </Box>
      </Heading>

      {entries.length === 0 ? (
        <Text color="brand.muted" fontSize="sm">
          No submissions yet today — claim #1!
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

              <HStack gap={2} flexShrink={0}>
                <Badge
                  bg="rgba(3, 159, 190, 0.16)"
                  color="brand.cyan"
                  borderRadius="full"
                  px={2.5}
                  fontWeight="700"
                >
                  {entry.score} pts
                </Badge>

                {showRecruit &&
                  entry.friendshipStatus === "none" &&
                  onRecruit && (
                    <Button
                      {...goldButtonProps}
                      size="xs"
                      onClick={() => onRecruit(entry.username)}
                    >
                      RECRUIT
                    </Button>
                  )}
                {showRecruit && entry.friendshipStatus === "pending" && (
                  <Badge color="brand.gold" bg="rgba(244, 175, 27, 0.14)">
                    PENDING
                  </Badge>
                )}
                {showRecruit && entry.friendshipStatus === "friend" && (
                  <Badge color="brand.cyan" bg="rgba(3, 159, 190, 0.14)">
                    SQUAD
                  </Badge>
                )}
              </HStack>
            </HStack>
          ))}
        </VStack>
      )}
    </Box>
  );
}

export interface DailyPuzzlePanelProps {
  quizMode?: "global" | "squad";
  onChangeQuizMode?: (mode: "global" | "squad") => void;
}

export default function DailyPuzzlePanel({
  quizMode: controlledMode,
  onChangeQuizMode,
}: DailyPuzzlePanelProps) {
  const { challenge, isLoading, isError, isSubmitting, error, submitAnswers } =
    useChallenge();
  const { sendRequest } = useFriends();

  const [selected, setSelected] = useState<(number | null)[]>([]);
  const [started, setStarted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [localMode, setLocalMode] = useState<"global" | "squad">("global");
  const quizMode = controlledMode ?? localMode;
  const setQuizMode = onChangeQuizMode ?? setLocalMode;
  const startedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!started || challenge?.submission) return;
    const id = setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [started, challenge?.submission]);

  if (isLoading) return <Spinner size="lg" color="brand.cyan" />;
  if (isError || !challenge) {
    return <Text color="#FF5C77">Could not load today&apos;s puzzle.</Text>;
  }

  const answers =
    selected.length === challenge.questions.length
      ? selected
      : Array(challenge.questions.length).fill(null);

  const allAnswered = answers.every((a) => a !== null);

  function pickOption(qIdx: number, optIdx: number) {
    const next = [...answers];
    next[qIdx] = optIdx;
    setSelected(next);
  }

  async function handleSubmit() {
    if (!allAnswered) return;
    const durationMs = Math.max(
      1000,
      Date.now() - (startedAtRef.current ?? Date.now()),
    );
    await submitAnswers(answers as number[], durationMs);
  }

  function handleStart() {
    startedAtRef.current = Date.now();
    setElapsedSec(0);
    setStarted(true);
  }

  const sub = challenge.submission;

  return (
    <VStack align="stretch" gap={5}>
      <HStack gap={2} flexWrap="wrap">
        <Button
          {...(quizMode === "global" ? primaryButtonProps : outlineButtonProps)}
          size="xs"
          onClick={() => setQuizMode("global")}
        >
          GLOBAL SPRINT
        </Button>
        <Button
          {...(quizMode === "squad" ? goldButtonProps : outlineButtonProps)}
          size="xs"
          onClick={() => setQuizMode("squad")}
        >
          KNOW YOUR SQUAD
        </Button>
      </HStack>

      {quizMode === "squad" ? (
        <SquadQuizPanel />
      ) : (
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
                    {challenge.title}
                  </Heading>
                  <Text fontSize="xs" color="brand.muted">
                    {challenge.date} (UTC)
                  </Text>
                </Box>

                <HStack gap={2}>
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
                  >
                    🔥 {challenge.streak} DAY STREAK
                  </Badge>
                </HStack>
              </HStack>

              {!sub && !started ? (
                <Box
                  p={6}
                  bg="brand.void"
                  borderRadius="lg"
                  borderWidth="1px"
                  borderColor="rgba(3, 159, 190, 0.25)"
                  textAlign="center"
                >
                  <Heading size="sm" mb={2} color="brand.text">
                    READY FOR TODAY&apos;S SPRINT?
                  </Heading>
                  <Text color="brand.muted" fontSize="sm" mb={5}>
                    {challenge.questions.length} gaming trivia questions. Your
                    timer starts the moment you click Start — speed and accuracy
                    both count toward your score!
                  </Text>
                  <Button {...goldButtonProps} size="md" onClick={handleStart}>
                    START CHALLENGE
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
                      borderColor="brand.cyan"
                    >
                      <HStack justify="space-between" flexWrap="wrap" gap={2}>
                        <Text fontWeight="700" color="brand.gold" fontSize="lg">
                          {sub.score} PTS
                        </Text>
                        <Text fontSize="sm" color="brand.text" fontWeight="600">
                          {sub.correctCount} / {sub.totalQuestions} Correct ·{" "}
                          {(sub.durationMs / 1000).toFixed(1)}s
                        </Text>
                      </HStack>
                    </Box>
                  )}

                  <VStack align="stretch" gap={5}>
                    {challenge.questions.map((q, qIdx) => {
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
                            <Box as="span" color="brand.cyan" mr={2}>
                              Q{qIdx + 1}.
                            </Box>
                            {q.prompt}
                          </Text>

                          <VStack align="stretch" gap={2}>
                            {q.options.map((opt, optIdx) => {
                              const isSelected = userPick === optIdx;
                              const isCorrect =
                                sub && q.correctIndex === optIdx;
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

                  {error && (
                    <Text color="#FF5C77" fontSize="sm" mt={3}>
                      {error}
                    </Text>
                  )}

                  {!sub && (
                    <Button
                      {...goldButtonProps}
                      w="100%"
                      mt={5}
                      loading={isSubmitting}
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
            <VStack align="stretch" gap={6}>
              <LeaderboardTable
                title="Squad"
                accent="brand.gold"
                entries={challenge.squadLeaderboard}
              />
              <LeaderboardTable
                title="Global"
                accent="brand.cyan"
                entries={challenge.globalLeaderboard}
                showRecruit
                onRecruit={(username) => sendRequest(username)}
              />
            </VStack>
          </GridItem>
        </Grid>
      )}
    </VStack>
  );
}
