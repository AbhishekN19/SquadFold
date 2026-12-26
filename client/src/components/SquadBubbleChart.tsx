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

interface PlayerSlice {
  userId: string;
  username: string;
  minutes: number;
  color: string;
}

interface GameBubbleItem {
  appId: number;
  gameName: string;
  totalMinutes: number;
  players: PlayerSlice[];
}

interface HierarchyNodeData {
  children?: GameBubbleItem[];
}

const PLAYER_COLORS = ["#039FBE", "#F4AF1B", "#38BDF8", "#A855F7", "#22C55E"];

const WIDTH = 640;
const HEIGHT = 420;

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
  const [hoveredAppId, setHoveredAppId] = useState<number | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<number | null>(null);

  const { leaves, legend } = useMemo(() => {
    const playerLegend: { username: string; color: string }[] = [];
    const byApp = new Map<number, GameBubbleItem>();

    squad.forEach((member, idx) => {
      if (member.status !== "synced") return;
      const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
      playerLegend.push({ username: member.username, color });

      for (const game of member.games) {
        const minutes =
          metric === "weekly" ? game.weeklyMinutes : game.totalMinutes;
        if (minutes <= 0) continue;

        const existing = byApp.get(game.appId);
        if (existing) {
          existing.totalMinutes += minutes;
          existing.players.push({
            userId: member.userId,
            username: member.username,
            minutes,
            color,
          });
        } else {
          byApp.set(game.appId, {
            appId: game.appId,
            gameName: game.name,
            totalMinutes: minutes,
            players: [
              {
                userId: member.userId,
                username: member.username,
                minutes,
                color,
              },
            ],
          });
        }
      }
    });

    const items = [...byApp.values()].map((item) => ({
      ...item,
      players: [...item.players].sort((a, b) => b.minutes - a.minutes),
    }));

    if (items.length === 0) {
      return { leaves: [], legend: playerLegend };
    }

    const root = d3
      .hierarchy<HierarchyNodeData | GameBubbleItem>({ children: items })
      .sum((d) => ("totalMinutes" in d ? d.totalMinutes : 0));

    const pack = d3
      .pack<HierarchyNodeData | GameBubbleItem>()
      .size([WIDTH, HEIGHT])
      .padding(8);

    return {
      leaves: pack(root).leaves(),
      legend: playerLegend,
    };
  }, [squad, metric]);

  const hoveredLeaf = leaves.find(
    (l) => "appId" in l.data && l.data.appId === hoveredAppId,
  );
  const hovered =
    hoveredLeaf && "appId" in hoveredLeaf.data ? hoveredLeaf.data : null;

  const selectedLeaf = leaves.find(
    (l) => "appId" in l.data && l.data.appId === selectedAppId,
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

  const pieGen = d3
    .pie<PlayerSlice>()
    .value((d) => d.minutes)
    .sort(null);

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
          {hovered ? (
            <Text fontSize="xs" fontWeight="600" color="brand.text">
              <Box as="span" color="brand.gold">
                {hovered.gameName}
              </Box>
              {" · "}
              {hovered.players
                .map((p) => `${p.username}: ${(p.minutes / 60).toFixed(1)}h`)
                .join(" vs ")}
              {" · "}
              <Box as="span" color="brand.muted">
                Click to expand
              </Box>
            </Text>
          ) : (
            <Text fontSize="xs" color="brand.muted">
              Each circle is a game split by player hours · Hover to inspect ·
              Click to compare achievements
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
              if (!("appId" in leaf.data)) return null;
              const isHovered = hoveredAppId === leaf.data.appId;
              const clipR = isHovered ? Math.max(leaf.r, 112) : leaf.r;
              return (
                <clipPath
                  key={leaf.data.appId}
                  id={`game-circle-clip-${leaf.data.appId}`}
                >
                  <circle r={clipR} />
                </clipPath>
              );
            })}
          </defs>

          {[...leaves]
            .sort((a, b) => {
              const aH =
                "appId" in a.data && a.data.appId === hoveredAppId ? 1 : 0;
              const bH =
                "appId" in b.data && b.data.appId === hoveredAppId ? 1 : 0;
              return aH - bH;
            })
            .map((leaf) => {
              if (!("appId" in leaf.data)) return null;
              const d = leaf.data;
              const isHovered = hoveredAppId === d.appId;
              const dimmed = hoveredAppId !== null && !isHovered;

              const hoverR = Math.max(leaf.r, 112);
              const activeR = isHovered ? hoverR : leaf.r;
              const scale = dimmed ? 0.75 : 1;

              const tx = isHovered
                ? Math.min(Math.max(leaf.x, hoverR + 6), WIDTH - hoverR - 6)
                : leaf.x;
              const ty = isHovered
                ? Math.min(Math.max(leaf.y, hoverR + 6), HEIGHT - hoverR - 6)
                : leaf.y;

              const arcs = pieGen(d.players);
              const arcGen = d3
                .arc<d3.PieArcDatum<PlayerSlice>>()
                .innerRadius(0)
                .outerRadius(activeR);
              const labelArcGen = d3
                .arc<d3.PieArcDatum<PlayerSlice>>()
                .innerRadius(activeR * 0.52)
                .outerRadius(activeR * 0.52);

              const maxChars = Math.max(8, Math.floor(leaf.r / 5.2));
              const shortName =
                d.gameName.length > maxChars
                  ? `${d.gameName.slice(0, maxChars - 1)}…`
                  : d.gameName;

              return (
                <g
                  key={d.appId}
                  transform={`translate(${tx}, ${ty}) scale(${scale})`}
                  onMouseEnter={() => setHoveredAppId(d.appId)}
                  onMouseLeave={() => setHoveredAppId(null)}
                  onClick={() => setSelectedAppId(d.appId)}
                  style={{
                    cursor: "pointer",
                    opacity: dimmed ? 0.32 : 1,
                    transition:
                      "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease",
                  }}
                >
                  <image
                    href={getSteamImageUrl(d.appId)}
                    x={-activeR}
                    y={-activeR}
                    width={activeR * 2}
                    height={activeR * 2}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#game-circle-clip-${d.appId})`}
                  />

                  {arcs.map((arcItem) => {
                    const p = arcItem.data;
                    const pathData = arcGen(arcItem) ?? "";
                    const [lx, ly] = labelArcGen.centroid(arcItem);
                    const angleSpan = arcItem.endAngle - arcItem.startAngle;
                    const showSliceLabel =
                      d.players.length > 1 &&
                      (isHovered || (activeR >= 56 && angleSpan >= 0.7));

                    return (
                      <g key={p.userId}>
                        <path
                          d={pathData}
                          fill={p.color}
                          fillOpacity={isHovered ? 0.34 : 0.44}
                          stroke="#000000"
                          strokeWidth={d.players.length > 1 ? 1.8 : 0}
                        />
                        {showSliceLabel && (
                          <text
                            x={lx}
                            y={ly}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#F8FAFC"
                            fontSize={isHovered ? "11" : "9.5"}
                            fontWeight="700"
                            style={{
                              pointerEvents: "none",
                              textShadow: "0 1px 4px rgba(0,0,0,0.95)",
                            }}
                          >
                            {(p.minutes / 60).toFixed(0)}h
                          </text>
                        )}
                      </g>
                    );
                  })}

                  <circle
                    r={activeR}
                    fill="none"
                    stroke={isHovered ? "#F4AF1B" : "rgba(248, 250, 252, 0.35)"}
                    strokeWidth={isHovered ? 3 : 1.5}
                  />

                  {isHovered ? (
                    <foreignObject
                      x={-activeR * 0.78}
                      y={-activeR * 0.45}
                      width={activeR * 1.56}
                      height={activeR * 0.9}
                      style={{ pointerEvents: "none" }}
                    >
                      <Box
                        h="100%"
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        justifyContent="center"
                        textAlign="center"
                        px={1}
                      >
                        <Box
                          bg="rgba(0, 0, 0, 0.86)"
                          borderWidth="1px"
                          borderColor="rgba(244, 175, 27, 0.6)"
                          borderRadius="lg"
                          px={2.5}
                          py={1.5}
                          maxW="100%"
                        >
                          <Text
                            color="#F8FAFC"
                            fontSize="xs"
                            fontWeight="700"
                            lineHeight="1.2"
                            wordBreak="break-word"
                          >
                            {d.gameName}
                          </Text>
                          <VStack gap={0} mt={1}>
                            {d.players.slice(0, 3).map((p) => (
                              <Text
                                key={p.userId}
                                fontSize="2xs"
                                fontWeight="700"
                                style={{ color: p.color }}
                              >
                                {p.username}: {(p.minutes / 60).toFixed(1)}h
                              </Text>
                            ))}
                          </VStack>
                        </Box>
                      </Box>
                    </foreignObject>
                  ) : (
                    leaf.r >= 46 && (
                      <>
                        <text
                          textAnchor="middle"
                          dy="-0.15em"
                          fill="#F8FAFC"
                          fontSize={Math.min(13, Math.max(9.5, leaf.r / 4.5))}
                          fontWeight="700"
                          style={{
                            pointerEvents: "none",
                            textShadow: "0 1px 5px rgba(0,0,0,0.98)",
                          }}
                        >
                          {shortName}
                        </text>
                        <text
                          textAnchor="middle"
                          dy="1.15em"
                          fill="#F4AF1B"
                          fontSize={Math.min(11, Math.max(8.5, leaf.r / 5.2))}
                          fontWeight="700"
                          style={{
                            pointerEvents: "none",
                            textShadow: "0 1px 5px rgba(0,0,0,0.98)",
                          }}
                        >
                          {(d.totalMinutes / 60).toFixed(1)}h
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
        onClose={() => setSelectedAppId(null)}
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
                onClick={() => setSelectedAppId(null)}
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
            <HStack gap={2} flexWrap="wrap" mb={4}>
              {selected.players.map((p) => (
                <Box
                  key={p.userId}
                  px={2.5}
                  py={1}
                  borderRadius="full"
                  bg="brand.void"
                  borderWidth="1px"
                  style={{ borderColor: p.color }}
                >
                  <Text fontSize="xs" fontWeight="700" style={{ color: p.color }}>
                    {p.username}: {(p.minutes / 60).toFixed(1)} hrs
                  </Text>
                </Box>
              ))}
            </HStack>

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
                    borderColor="rgba(148, 163, 184, 0.15)"
                  >
                    <HStack justify="space-between" mb={1.5}>
                      <Text fontSize="sm" fontWeight="700" color="brand.text">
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
              </VStack>
            ) : null}
          </>
        )}
      </SquadModal>
    </VStack>
  );
}
