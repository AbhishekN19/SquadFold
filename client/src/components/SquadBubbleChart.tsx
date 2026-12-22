import {
  Box,
  Button,
  HStack,
  Image,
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
import SquadModal from "./SquadModal";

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
            overflow: "visible",
          }}
        >
          <defs>
            {leaves.map((leaf) => {
              if (!("id" in leaf.data)) return null;
              const isHovered = hoveredId === leaf.data.id;
              const clipR = isHovered ? Math.max(leaf.r, 108) : leaf.r;
              return (
                <clipPath key={leaf.data.id} id={`bubble-clip-${leaf.data.id}`}>
                  <circle r={clipR} />
                </clipPath>
              );
            })}
          </defs>

          {[...leaves]
            .sort((a, b) => {
              const aHovered = "id" in a.data && a.data.id === hoveredId ? 1 : 0;
              const bHovered = "id" in b.data && b.data.id === hoveredId ? 1 : 0;
              return aHovered - bHovered;
            })
            .map((leaf) => {
              if (!("id" in leaf.data)) return null;
              const d = leaf.data;
              const isHovered = hoveredId === d.id;
              const dimmed = hoveredId !== null && !isHovered;

              const hoverR = Math.max(leaf.r, 108);
              const activeR = isHovered ? hoverR : leaf.r;
              const scale = dimmed ? 0.72 : 1;

              const tx = isHovered
                ? Math.min(Math.max(leaf.x, hoverR + 6), WIDTH - hoverR - 6)
                : leaf.x;
              const ty = isHovered
                ? Math.min(Math.max(leaf.y, hoverR + 6), HEIGHT - hoverR - 6)
                : leaf.y;

              const maxChars = Math.max(8, Math.floor(leaf.r / 5.2));
              const shortName =
                d.gameName.length > maxChars
                  ? `${d.gameName.slice(0, maxChars - 1)}…`
                  : d.gameName;

              return (
                <g
                  key={d.id}
                  transform={`translate(${tx}, ${ty}) scale(${scale})`}
                  onMouseEnter={() => setHoveredId(d.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId(d.id)}
                  style={{
                    cursor: "pointer",
                    opacity: dimmed ? 0.3 : 1,
                    transition:
                      "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease",
                  }}
                >
                  <circle r={activeR} fill={d.color} fillOpacity={0.2} />
                  <image
                    href={getSteamImageUrl(d.appId)}
                    x={-activeR}
                    y={-activeR}
                    width={activeR * 2}
                    height={activeR * 2}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#bubble-clip-${d.id})`}
                  />
                  <circle
                    r={activeR}
                    fill={d.color}
                    fillOpacity={isHovered ? 0.1 : 0.36}
                    stroke={isHovered ? "#F4AF1B" : d.color}
                    strokeWidth={isHovered ? 3 : 1.5}
                  />

                  {isHovered ? (
                    <foreignObject
                      x={-activeR * 0.8}
                      y={-activeR * 0.55}
                      width={activeR * 1.6}
                      height={activeR * 1.1}
                      style={{ pointerEvents: "none" }}
                    >
                      <Box
                        h="100%"
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        justifyContent="center"
                        textAlign="center"
                        px={2}
                      >
                        <Box
                          bg="rgba(0, 0, 0, 0.84)"
                          borderWidth="1px"
                          borderColor="rgba(244, 175, 27, 0.55)"
                          borderRadius="lg"
                          px={3}
                          py={2}
                          maxW="100%"
                        >
                          <Text
                            color="#F8FAFC"
                            fontSize="xs"
                            fontWeight="700"
                            lineHeight="1.25"
                            wordBreak="break-word"
                          >
                            {d.gameName}
                          </Text>
                          <Text
                            color="#F4AF1B"
                            fontSize="xs"
                            fontWeight="700"
                            mt={0.5}
                          >
                            {(d.minutes / 60).toFixed(1)} hrs
                          </Text>
                        </Box>
                      </Box>
                    </foreignObject>
                  ) : (
                    leaf.r >= 52 && (
                      <>
                        <text
                          textAnchor="middle"
                          dy="-0.15em"
                          fill="#F8FAFC"
                          fontSize={Math.min(13, Math.max(10, leaf.r / 4.5))}
                          fontWeight="700"
                          style={{ textShadow: "0 1px 4px rgba(0,0,0,0.95)" }}
                        >
                          {shortName}
                        </text>
                        <text
                          textAnchor="middle"
                          dy="1.15em"
                          fill="#F4AF1B"
                          fontSize={Math.min(11, Math.max(9, leaf.r / 5.2))}
                          fontWeight="700"
                          style={{ textShadow: "0 1px 4px rgba(0,0,0,0.95)" }}
                        >
                          {(d.minutes / 60).toFixed(1)}h
                        </text>
                      </>
                    )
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

      <SquadModal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.gameName}
        maxW={{ base: "95vw", md: "540px" }}
        borderColor="brand.cyan"
        headerMedia={
          selected ? (
            <Image
              src={getSteamImageUrl(selected.appId)}
              alt={selected.gameName}
              w="100%"
              maxH={{ base: "150px", sm: "200px" }}
              objectFit="cover"
              flexShrink={0}
            />
          ) : null
        }
        footer={
          selected ? (
            <>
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
            </>
          ) : null
        }
      >
        {selected && (
          <>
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

            <Separator borderColor="rgba(148, 163, 184, 0.16)" mb={4} />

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
                        color={entry.available ? "brand.cyan" : "brand.muted"}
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
          </>
        )}
      </SquadModal>
    </VStack>
  );
}
