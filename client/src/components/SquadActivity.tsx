import {
  Badge,
  Box,
  Button,
  Heading,
  HStack,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { useAuth } from "../features/auth";
import { useSteam } from "../features/steam";
import {
  goldButtonProps,
  listRowProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
} from "../theme";
import SquadBubbleChart from "./SquadBubbleChart";

function formatHours(minutes: number): string {
  return `${(minutes / 60).toFixed(1)} hrs`;
}

export default function SquadActivity() {
  const { user } = useAuth();
  const [metric, setMetric] = useState<"weekly" | "total">("weekly");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const { isLinked, isSyncing, isLoadingActivity, squadActivity, syncSteam } =
    useSteam();

  // Hide members who haven't linked their Steam account
  const linkedMembers = squadActivity.filter((m) => m.status !== "unlinked");

  // Default to the logged-in user's entry, or the first linked member
  const defaultMember =
    linkedMembers.find((m) => m.userId === user?.id) ?? linkedMembers[0];
  const activeMember =
    linkedMembers.find((m) => m.userId === selectedMemberId) ?? defaultMember;

  return (
    <Box {...squadCardProps} mb={6}>
      <HStack
        justify="space-between"
        align="center"
        mb={4}
        flexWrap="wrap"
        gap={3}
      >
        <Box>
          <Heading size="md" letterSpacing="0.04em" textTransform="uppercase">
            Squad{" "}
            <Box as="span" color="brand.cyan">
              Activity
            </Box>
          </Heading>
          <Text color="brand.muted" fontSize="sm">
            Top Steam games across you and your linked squad (daily snapshots).
          </Text>
        </Box>

        {isLinked && (
          <Button
            {...primaryButtonProps}
            size="sm"
            loading={isSyncing}
            onClick={syncSteam}
          >
            SYNC NOW
          </Button>
        )}
      </HStack>

      {isLoadingActivity ? (
        <Spinner color="brand.cyan" />
      ) : (
        <VStack align="stretch" gap={4}>
          <HStack gap={2}>
            <Button
              {...(metric === "weekly"
                ? primaryButtonProps
                : outlineButtonProps)}
              size="xs"
              onClick={() => setMetric("weekly")}
            >
              THIS WEEK
            </Button>
            <Button
              {...(metric === "total"
                ? primaryButtonProps
                : outlineButtonProps)}
              size="xs"
              onClick={() => setMetric("total")}
            >
              ALL-TIME TOP
            </Button>
          </HStack>

          <SquadBubbleChart squad={linkedMembers} metric={metric} />

          {linkedMembers.length > 0 && (
            <VStack align="stretch" gap={3}>
              <HStack gap={2} flexWrap="wrap" align="center">
                <Text
                  fontSize="xs"
                  fontWeight="700"
                  letterSpacing="0.06em"
                  color="brand.muted"
                >
                  VIEW PLAYER:
                </Text>
                {linkedMembers.map((member) => {
                  const isActive = activeMember?.userId === member.userId;
                  const isMe = member.userId === user?.id;
                  return (
                    <Button
                      key={member.userId}
                      size="xs"
                      {...(isActive ? goldButtonProps : outlineButtonProps)}
                      onClick={() => setSelectedMemberId(member.userId)}
                    >
                      {isMe ? `${member.username} (You)` : member.username}
                    </Button>
                  );
                })}
              </HStack>

              {activeMember && (
                <Box
                  p={4}
                  bg="brand.void"
                  borderWidth="1px"
                  borderColor="rgba(148, 163, 184, 0.16)"
                  borderRadius="lg"
                >
                  <HStack justify="space-between" mb={2}>
                    <Text fontWeight="700" color="brand.gold">
                      {activeMember.username}
                    </Text>
                    <Badge
                      bg="rgba(3, 159, 190, 0.14)"
                      color={
                        activeMember.status === "synced"
                          ? "brand.cyan"
                          : "brand.muted"
                      }
                      borderRadius="full"
                      px={2.5}
                      fontSize="xs"
                    >
                      {activeMember.status.replace("_", " ").toUpperCase()}
                    </Badge>
                  </HStack>

                  {activeMember.status === "pending_sync" && (
                    <Text color="brand.muted" fontSize="sm">
                      Linked — waiting for first playtime sync.
                    </Text>
                  )}
                  {activeMember.status === "private" && (
                    <Text color="brand.muted" fontSize="sm">
                      Steam Game Details are set to Private.
                    </Text>
                  )}
                  {activeMember.status === "synced" &&
                    activeMember.games.length === 0 && (
                      <Text color="brand.muted" fontSize="sm">
                        No Steam playtime recorded yet.
                      </Text>
                    )}
                  {activeMember.status === "synced" &&
                    activeMember.games.length > 0 && (
                      <VStack align="stretch" gap={1.5} mt={2}>
                        {activeMember.games.slice(0, 5).map((g) => (
                          <HStack
                            key={g.appId}
                            {...listRowProps}
                            justify="space-between"
                          >
                            <Text fontSize="sm" fontWeight="500">
                              {g.name}
                            </Text>
                            <Text
                              fontSize="xs"
                              color="brand.cyan"
                              fontWeight="700"
                            >
                              {g.weeklyMinutes > 0
                                ? `${formatHours(g.weeklyMinutes)} this week`
                                : `${formatHours(g.totalMinutes)} total`}
                            </Text>
                          </HStack>
                        ))}
                      </VStack>
                    )}
                </Box>
              )}
            </VStack>
          )}
        </VStack>
      )}
    </Box>
  );
}
