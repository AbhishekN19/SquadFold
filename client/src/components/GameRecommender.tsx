import {
  Badge,
  Box,
  Button,
  Grid,
  Heading,
  HStack,
  Image,
  Link,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { useSteam } from "../features/steam";
import { useLazyRecommendSteamGameQuery } from "../features/steam/steam.api";
import type {
  RecommendedGame,
  RecommendMode,
} from "../features/steam/steam.types";
import {
  goldButtonProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
} from "../theme";

const UNPLAYED_HOUR_OPTIONS = [
  { label: "0h (Untouched)", value: 0 },
  { label: "Under 1h", value: 1 },
  { label: "Under 2h", value: 2 },
  { label: "Under 5h", value: 5 },
];

const REVISIT_HOUR_OPTIONS = [
  { label: "2h+ played", value: 2 },
  { label: "5h+ played", value: 5 },
  { label: "15h+ played", value: 15 },
  { label: "50h+ played", value: 50 },
];

function formatHours(minutes: number): string {
  if (minutes <= 0) return "0h played";
  const hrs = minutes / 60;
  return hrs < 1 ? `${minutes}m played` : `${hrs.toFixed(1)}h played`;
}

export default function GameRecommender() {
  const { isLinked, linkSteam } = useSteam();
  const [mode, setMode] = useState<RecommendMode>("unplayed");
  const [maxHours, setMaxHours] = useState<number>(0);
  const [minHours, setMinHours] = useState<number>(5);
  const [seenAppIds, setSeenAppIds] = useState<number[]>([]);

  const [triggerRecommend, { data, isFetching, isError }] =
    useLazyRecommendSteamGameQuery();

  async function handlePick(resetHistory = false) {
    const exclude = resetHistory ? [] : seenAppIds;
    const res = await triggerRecommend(
      { mode, maxHours, minHours, excludeAppIds: exclude },
      false,
    );
    const primary = res.data?.recommendations?.[0];
    if (primary) {
      setSeenAppIds((prev) =>
        resetHistory
          ? [primary.appId]
          : [...new Set([...prev, primary.appId])].slice(-30),
      );
    }
  }

  const primary: RecommendedGame | undefined = data?.recommendations?.[0];
  const alternates: RecommendedGame[] = data?.recommendations?.slice(1) ?? [];

  return (
    <Box {...squadCardProps}>
      <VStack align="stretch" gap={4}>
        <HStack justify="space-between" align="center" flexWrap="wrap" gap={3}>
          <Box>
            <HStack gap={2} mb={1}>
              <Heading
                size="md"
                letterSpacing="0.04em"
                textTransform="uppercase"
              >
                Library{" "}
                <Box as="span" color="brand.cyan">
                  Recommender
                </Box>
              </Heading>
              <Badge
                bg="rgba(244, 175, 27, 0.14)"
                color="brand.gold"
                borderWidth="1px"
                borderColor="rgba(244, 175, 27, 0.4)"
                borderRadius="full"
                px={2.5}
                fontSize="xs"
              >
                STEAM BACKLOG
              </Badge>
            </HStack>
            <Text color="brand.muted" fontSize="sm">
              Pick an untouched game from your Steam library or revisit an old
              favorite.
            </Text>
          </Box>

          {!isLinked && (
            <Button {...goldButtonProps} size="sm" onClick={linkSteam}>
              LINK STEAM TO USE
            </Button>
          )}
        </HStack>

        {isLinked && (
          <>
            <HStack gap={2} flexWrap="wrap">
              <Button
                size="sm"
                {...(mode === "unplayed"
                  ? primaryButtonProps
                  : outlineButtonProps)}
                onClick={() => {
                  setMode("unplayed");
                  setSeenAppIds([]);
                }}
              >
                Unplayed Backlog
              </Button>
              <Button
                size="sm"
                {...(mode === "revisit" ? goldButtonProps : outlineButtonProps)}
                onClick={() => {
                  setMode("revisit");
                  setSeenAppIds([]);
                }}
              >
                Revisit an Old Game
              </Button>
            </HStack>

            <HStack gap={2} flexWrap="wrap" align="center">
              <Text
                fontSize="xs"
                color="brand.muted"
                fontWeight="700"
                letterSpacing="0.06em"
              >
                {mode === "unplayed" ? "MAX HOURS:" : "MIN HOURS:"}
              </Text>
              {(mode === "unplayed"
                ? UNPLAYED_HOUR_OPTIONS
                : REVISIT_HOUR_OPTIONS
              ).map((opt) => {
                const active =
                  mode === "unplayed"
                    ? maxHours === opt.value
                    : minHours === opt.value;
                return (
                  <Button
                    key={opt.value}
                    size="xs"
                    borderRadius="full"
                    variant="outline"
                    borderColor={active ? "brand.cyan" : "brand.border"}
                    bg={active ? "rgba(3, 159, 190, 0.16)" : "transparent"}
                    color={active ? "brand.cyan" : "brand.muted"}
                    _hover={{ color: "brand.text", borderColor: "brand.cyan" }}
                    onClick={() => {
                      if (mode === "unplayed") setMaxHours(opt.value);
                      else setMinHours(opt.value);
                      setSeenAppIds([]);
                    }}
                  >
                    {opt.label}
                  </Button>
                );
              })}

              <Button
                {...goldButtonProps}
                size="sm"
                ml={{ base: 0, md: "auto" }}
                loading={isFetching}
                onClick={() => handlePick(false)}
              >
                {primary ? "REROLL GAME" : "RECOMMEND ME A GAME"}
              </Button>
            </HStack>

            {isFetching && (
              <HStack gap={2} py={3}>
                <Spinner size="sm" color="brand.cyan" />
                <Text fontSize="sm" color="brand.muted">
                  Scanning your Steam library...
                </Text>
              </HStack>
            )}

            {isError && (
              <Text fontSize="sm" color="#FF5C77">
                Could not load recommendations from Steam right now.
              </Text>
            )}

            {data?.privacyRestricted && !isFetching && (
              <Box
                p={4}
                borderRadius="xl"
                borderWidth="1px"
                borderColor="rgba(244, 175, 27, 0.35)"
                bg="rgba(244, 175, 27, 0.08)"
              >
                <Text fontSize="sm" color="brand.gold" fontWeight="600">
                  Your Steam Game Details are set to Private.
                </Text>
                <Text fontSize="xs" color="brand.muted" mt={1}>
                  Set &ldquo;Game details&rdquo; to Public in your Steam Privacy
                  Settings so SquadFold can read your library.
                </Text>
              </Box>
            )}

            {data &&
              !data.privacyRestricted &&
              data.matchingCount === 0 &&
              !isFetching && (
                <Text fontSize="sm" color="brand.muted">
                  No games matched that filter out of {data.totalLibraryCount}{" "}
                  owned games. Try adjusting the hours filter!
                </Text>
              )}

            {primary && data && !isFetching && (
              <VStack align="stretch" gap={4} pt={1}>
                <Box
                  borderRadius="xl"
                  overflow="hidden"
                  borderWidth="1px"
                  borderColor="rgba(3, 159, 190, 0.4)"
                  bg="rgba(10, 14, 20, 0.9)"
                >
                  <Grid
                    templateColumns={{ base: "1fr", md: "300px 1fr" }}
                    gap={0}
                  >
                    <Image
                      src={primary.headerImage}
                      alt={primary.name}
                      w="100%"
                      h="100%"
                      maxH="200px"
                      objectFit="cover"
                    />
                    <VStack align="stretch" justify="space-between" p={4} gap={3}>
                      <Box>
                        <HStack gap={2} flexWrap="wrap" mb={1.5}>
                          <Badge
                            bg="rgba(3, 159, 190, 0.16)"
                            color="brand.cyan"
                            borderRadius="full"
                            px={2.5}
                            fontSize="xs"
                          >
                            {formatHours(primary.playtimeMinutes)}
                          </Badge>
                          {primary.metacritic && (
                            <Badge
                              bg="rgba(244, 175, 27, 0.16)"
                              color="brand.gold"
                              borderRadius="full"
                              px={2.5}
                              fontSize="xs"
                            >
                              Metacritic {primary.metacritic}
                            </Badge>
                          )}
                          {primary.genres.map((g) => (
                            <Badge
                              key={g}
                              bg="rgba(148, 163, 184, 0.14)"
                              color="brand.text"
                              borderRadius="full"
                              px={2}
                              fontSize="2xs"
                            >
                              {g}
                            </Badge>
                          ))}
                        </HStack>

                        <Heading size="md" color="brand.text">
                          {primary.name}
                        </Heading>

                        {primary.shortDescription && (
                          <Text
                            fontSize="xs"
                            color="brand.muted"
                            mt={1.5}
                            lineClamp={3}
                          >
                            {primary.shortDescription}
                          </Text>
                        )}
                      </Box>

                      <HStack justify="space-between" flexWrap="wrap" gap={2}>
                        <Text fontSize="xs" color="brand.muted">
                          Picked from {data.matchingCount} matching games (
                          {data.totalLibraryCount} total)
                        </Text>
                        <HStack gap={2}>
                          <Link
                            href={`steam://run/${primary.appId}`}
                            _hover={{ textDecoration: "none" }}
                          >
                            <Button {...primaryButtonProps} size="xs">
                              LAUNCH IN STEAM
                            </Button>
                          </Link>
                          <Link
                            href={primary.storeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            _hover={{ textDecoration: "none" }}
                          >
                            <Button {...outlineButtonProps} size="xs">
                              STORE PAGE
                            </Button>
                          </Link>
                        </HStack>
                      </HStack>
                    </VStack>
                  </Grid>
                </Box>

                {alternates.length > 0 && (
                  <Box>
                    <Text
                      fontSize="xs"
                      color="brand.muted"
                      fontWeight="700"
                      letterSpacing="0.06em"
                      mb={2}
                    >
                      OTHER OPTIONS FROM YOUR LIBRARY
                    </Text>
                    <Grid
                      templateColumns={{
                        base: "1fr",
                        sm: "repeat(3, 1fr)",
                      }}
                      gap={3}
                    >
                      {alternates.map((alt) => (
                        <Link
                          key={alt.appId}
                          href={alt.storeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          _hover={{ textDecoration: "none" }}
                        >
                          <Box
                            borderRadius="lg"
                            overflow="hidden"
                            borderWidth="1px"
                            borderColor="brand.border"
                            bg="rgba(10, 14, 20, 0.7)"
                            _hover={{ borderColor: "brand.cyan" }}
                            transition="border-color 0.2s ease"
                          >
                            <Image
                              src={alt.headerImage}
                              alt={alt.name}
                              w="100%"
                              h="90px"
                              objectFit="cover"
                            />
                            <Box p={2.5}>
                              <Text
                                fontSize="xs"
                                fontWeight="700"
                                color="brand.text"
                                truncate
                              >
                                {alt.name}
                              </Text>
                              <Text fontSize="2xs" color="brand.cyan">
                                {formatHours(alt.playtimeMinutes)}
                              </Text>
                            </Box>
                          </Box>
                        </Link>
                      ))}
                    </Grid>
                  </Box>
                )}
              </VStack>
            )}
          </>
        )}
      </VStack>
    </Box>
  );
}
