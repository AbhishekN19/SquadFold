import {
  Box,
  Button,
  Dialog,
  HStack,
  Image,
  Portal,
  Separator,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import * as d3 from "d3";
import { useMemo, useState } from "react";
import {
  useGetGameAchievementsQuery,
  type SquadMemberActivity,
} from "../features/steam";
import { goldButtonProps, outlineButtonProps } from "../theme";

interface BubbleItem {
  id: string;
  appId: number;
  userId: string;
  username: string;
  gameName: string;
  minutes: number;
  color: string;
}

interface HierarchyNodeData {
  children?: BubbleItem[];
}

const PLAYER_COLORS = ["#039FBE", "#F4AF1B", "#38BDF8", "#A855F7", "#22C55E"];

const WIDTH = 640;
const HEIGHT = 400;

function getSteamImageUrl(appId: number): string {
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`;
}

function getSteamStoreUrl(appId: number): string {
  return `https://store.steampowered.com/app/${appId}`;
}

interface Props {
  squad: SquadMemberActivity[];
  metric: "weekly" | "total";
}

export default function SquadBubbleChart({ squad, metric }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { leaves, legend } = useMemo(() => {
    const items: BubbleItem[] = [];
    const playerLegend: { username: string; color: string }[] = [];

    squad.forEach((member, idx) => {
      if (member.status !== "synced") return;
      const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
      playerLegend.push({ username: member.username, color });

      for (const game of member.games) {
        const minutes =
          metric === "weekly" ? game.weeklyMinutes : game.totalMinutes;
        if (minutes <= 0) continue;

        items.push({
          id: `${member.userId}-${game.appId}`,
          appId: game.appId,
          userId: member.userId,
          username: member.username,
          gameName: game.name,
          minutes,
          color,
        });
      }
    });

    if (items.length === 0) {
      return { leaves: [], legend: playerLegend };
    }

    const root = d3
      .hierarchy<HierarchyNodeData | BubbleItem>({ children: items })
      .sum((d) => ("minutes" in d ? d.minutes : 0));

    const pack = d3
      .pack<HierarchyNodeData | BubbleItem>()
      .size([WIDTH, HEIGHT])
      .padding(6);

    return {
      leaves: pack(root).leaves(),
      legend: playerLegend,
    };
  }, [squad, metric]);

  const hovered = leaves.find((l) => "id" in l.data && l.data.id === hoveredId);
  const selectedLeaf = leaves.find(
    (l) => "id" in l.data && l.data.id === selectedId,
  );
  const selected =
    selectedLeaf && "appId" in selectedLeaf.data ? selectedLeaf.data : null;

  const {
    data: achievementsData,
    isLoading: isLoadingAchievements,
    isError: isAchievementsError,
  } = useGetGameAchievementsQuery(selected?.appId ?? 0, {
    skip: !selected,
  });

  const selectedPlayerEntry = achievementsData?.squad.find(
    (s) => s.userId === selected?.userId,
  );

  if (leaves.length === 0) {
    return (
      <Box
        py={8}
        px={4}
        textAlign="center"
        bg="brand.void"
        borderRadius="lg"
        borderWidth="1px"
        borderColor="rgba(148, 163, 184, 0.15)"
      >
        <Text color="brand.muted" fontSize="sm">
          {metric === "weekly"
            ? "No weekly playtime diff yet — check back after tomorrow's snapshot or switch to All-Time!"
            : "No Steam playtime found to chart yet."}
        </Text>
      </Box>
    );
  }

  return (
    <VStack align="stretch" gap={3}>
      <Box
        bg="brand.void"
        borderRadius="lg"
        borderWidth="1px"
        borderColor="rgba(3, 159, 190, 0.22)"
        p={{ base: 2, sm: 4 }}
      >
        <Box minH="24px" mb={1} textAlign="center" px={2}>
          {hovered && "gameName" in hovered.data ? (
            <Text fontSize="xs" fontWeight="600" color="brand.text">
              <Box as="span" color="brand.gold">
                {hovered.data.username}
              </Box>
              {" · "}
              {hovered.data.gameName}
              {" · "}
              <Box as="span" color="brand.cyan">
                {(hovered.data.minutes / 60).toFixed(1)} hrs
              </Box>
              {" · "}
              <Box as="span" color="brand.muted">
                Click to expand
              </Box>
            </Text>
          ) : (
            <Text fontSize="xs" color="brand.muted">
              Hover to inspect · Click or tap any bubble to expand & compare
              achievements
            </Text>
          )}
        </Box>

        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          style={{
            width: "100%",
            height: "auto",
            maxHeight: "480px",
            display: "block",
          }}
        >
          <defs>
            {leaves.map((leaf, idx) => (
              <clipPath key={idx} id={`bubble-clip-${idx}`}>
                <circle r={leaf.r} />
              </clipPath>
            ))}
          </defs>

          {leaves.map((leaf, idx) => {
            if (!("id" in leaf.data)) return null;
            const d = leaf.data;
            const isHovered = hoveredId === d.id;
            const dimmed = hoveredId !== null && !isHovered;

            return (
              <g
                key={d.id}
                transform={`translate(${leaf.x}, ${leaf.y})`}
                onMouseEnter={() => setHoveredId(d.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setSelectedId(d.id)}
                style={{
                  cursor: "pointer",
                  opacity: dimmed ? 0.45 : 1,
                  transition: "opacity 0.2s ease",
                }}
              >
                <circle r={leaf.r} fill={d.color} fillOpacity={0.22} />
                <image
                  href={getSteamImageUrl(d.appId)}
                  x={-leaf.r}
                  y={-leaf.r}
                  width={leaf.r * 2}
                  height={leaf.r * 2}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#bubble-clip-${idx})`}
                />
                <circle
                  r={leaf.r}
                  fill={d.color}
                  fillOpacity={isHovered ? 0.22 : 0.42}
                  stroke={d.color}
                  strokeWidth={isHovered ? 2.5 : 1.75}
                />
                {leaf.r >= 26 && (
                  <>
                    <text
                      textAnchor="middle"
                      dy="-0.15em"
                      fill="#F8FAFC"
                      fontSize={Math.min(13, Math.max(9, leaf.r / 4))}
                      fontWeight="700"
                      style={{ textShadow: "0 1px 4px rgba(0,0,0,0.95)" }}
                    >
                      {d.gameName.length > 14
                        ? `${d.gameName.slice(0, 13)}…`
                        : d.gameName}
                    </text>
                    <text
                      textAnchor="middle"
                      dy="1.15em"
                      fill="#F4AF1B"
                      fontSize={Math.min(11, Math.max(8, leaf.r / 4.8))}
                      fontWeight="700"
                      style={{ textShadow: "0 1px 4px rgba(0,0,0,0.95)" }}
                    >
                      {(d.minutes / 60).toFixed(1)}h
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </Box>

      {legend.length > 0 && (
        <HStack gap={{ base: 3, sm: 4 }} flexWrap="wrap" justify="center">
          {legend.map((item) => (
            <HStack key={item.username} gap={1.5}>
              <Box w="8px" h="8px" borderRadius="full" bg={item.color} />
              <Text fontSize="xs" color="brand.muted">
                {item.username}
              </Text>
            </HStack>
          ))}
        </HStack>
      )}

      <Dialog.Root
        open={Boolean(selected)}
        placement="center"
        onOpenChange={(e) => {
          if (!e.open) setSelectedId(null);
        }}
      >
        <Portal>
          <Dialog.Backdrop
            bg="rgba(0, 0, 0, 0.82)"
            backdropFilter="blur(6px)"
            zIndex={1400}
          />
          <Dialog.Positioner p={4} zIndex={1500}>
            <Dialog.Content
              bg="brand.surface"
              color="brand.text"
              borderWidth="1px"
              borderColor="brand.cyan"
              borderRadius="xl"
              overflow="hidden"
              w="100%"
              maxW={{ base: "95vw", md: "540px" }}
              maxH="90vh"
              display="flex"
              flexDirection="column"
              boxShadow="0 20px 60px rgba(0, 0, 0, 0.9), 0 0 30px rgba(3, 159, 190, 0.25)"
            >
              {selected && (
                <>
                  <Image
                    src={getSteamImageUrl(selected.appId)}
                    alt={selected.gameName}
                    w="100%"
                    maxH={{ base: "150px", sm: "200px" }}
                    objectFit="cover"
                    flexShrink={0}
                  />
                  <Dialog.Header pb={1}>
                    <Dialog.Title fontSize={{ base: "lg", sm: "xl" }}>
                      {selected.gameName}
                    </Dialog.Title>
                  </Dialog.Header>

                  <Dialog.Body overflowY="auto">
                    <Text color="brand.muted" fontSize="sm" mb={4}>
                      Played by{" "}
                      <Box as="span" color="brand.gold" fontWeight="700">
                        {selected.username}
                      </Box>
                      {" · "}
                      <Box as="span" color="brand.cyan" fontWeight="700">
                        {(selected.minutes / 60).toFixed(1)} hrs
                      </Box>{" "}
                      ({metric === "weekly" ? "this week" : "all-time"})
                    </Text>

                    <Separator
                      borderColor="rgba(148, 163, 184, 0.16)"
                      mb={4}
                    />

                    <Text
                      fontSize="xs"
                      fontWeight="700"
                      letterSpacing="0.08em"
                      color="brand.muted"
                      mb={3}
                    >
                      SQUAD ACHIEVEMENTS COMPARISON
                    </Text>

                    {isLoadingAchievements ? (
                      <HStack gap={2} py={2}>
                        <Spinner size="sm" color="brand.cyan" />
                        <Text fontSize="sm" color="brand.muted">
                          Loading squad achievements...
                        </Text>
                      </HStack>
                    ) : isAchievementsError ? (
                      <Text fontSize="sm" color="#FF5C77">
                        Could not load achievements right now.
                      </Text>
                    ) : achievementsData ? (
                      <VStack align="stretch" gap={3}>
                        {achievementsData.squad.map((entry) => (
                          <Box
                            key={entry.userId}
                            p={3}
                            bg="brand.void"
                            borderRadius="lg"
                            borderWidth="1px"
                            borderColor={
                              entry.userId === selected.userId
                                ? "brand.cyan"
                                : "rgba(148, 163, 184, 0.15)"
                            }
                          >
                            <HStack justify="space-between" mb={1.5}>
                              <Text
                                fontSize="sm"
                                fontWeight="700"
                                color={
                                  entry.userId === selected.userId
                                    ? "brand.gold"
                                    : "brand.text"
                                }
                              >
                                {entry.username}
                              </Text>
                              <Text
                                fontSize="xs"
                                fontWeight="600"
                                color={
                                  entry.available ? "brand.cyan" : "brand.muted"
                                }
                              >
                                {entry.available
                                  ? `${entry.unlockedCount} / ${entry.totalCount} (${entry.percent}%)`
                                  : "Private or N/A"}
                              </Text>
                            </HStack>

                            {entry.available && (
                              <Box
                                w="100%"
                                h="6px"
                                bg="rgba(148, 163, 184, 0.15)"
                                borderRadius="full"
                                overflow="hidden"
                              >
                                <Box
                                  h="100%"
                                  w={`${entry.percent}%`}
                                  bgGradient="to-r"
                                  gradientFrom="brand.cyan"
                                  gradientTo="brand.gold"
                                  borderRadius="full"
                                  transition="width 0.4s ease"
                                />
                              </Box>
                            )}
                          </Box>
                        ))}

                        {selectedPlayerEntry?.available &&
                          selectedPlayerEntry.recentUnlocked.length > 0 && (
                            <Box mt={2}>
                              <Text
                                fontSize="xs"
                                fontWeight="700"
                                letterSpacing="0.08em"
                                color="brand.muted"
                                mb={2}
                              >
                                RECENT UNLOCKS ({selected.username})
                              </Text>
                              <VStack align="stretch" gap={1.5}>
                                {selectedPlayerEntry.recentUnlocked.map((a) => (
                                  <Box
                                    key={a.apiName}
                                    px={3}
                                    py={2}
                                    bg="brand.void"
                                    borderRadius="md"
                                    borderWidth="1px"
                                    borderColor="rgba(244, 175, 27, 0.25)"
                                  >
                                    <Text
                                      fontSize="xs"
                                      fontWeight="700"
                                      color="brand.gold"
                                    >
                                      {a.name}
                                    </Text>
                                    {a.description && (
                                      <Text fontSize="xs" color="brand.muted">
                                        {a.description}
                                      </Text>
                                    )}
                                  </Box>
                                ))}
                              </VStack>
                            </Box>
                          )}
                      </VStack>
                    ) : null}
                  </Dialog.Body>

                  <Dialog.Footer gap={2} flexWrap="wrap">
                    <Button
                      {...outlineButtonProps}
                      onClick={() => setSelectedId(null)}
                    >
                      Close
                    </Button>
                    <Button {...goldButtonProps} asChild>
                      <a
                        href={getSteamStoreUrl(selected.appId)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        OPEN ON STEAM ↗
                      </a>
                    </Button>
                  </Dialog.Footer>
                </>
              )}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </VStack>
  );
}
