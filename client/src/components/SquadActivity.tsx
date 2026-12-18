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
import { useSteam } from "../features/steam";
import { listRowProps, primaryButtonProps, squadCardProps } from "../theme";

function formatHours(minutes: number): string {
  return `${(minutes / 60).toFixed(1)} hrs`;
}

export default function SquadActivity() {
  const { isLinked, isSyncing, isLoadingActivity, squadActivity, syncSteam } =
    useSteam();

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
            Top Steam games across your squad (daily snapshots).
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
          {squadActivity.map((member) => (
            <Box
              key={member.userId}
              p={4}
              bg="brand.void"
              borderWidth="1px"
              borderColor="rgba(148, 163, 184, 0.16)"
              borderRadius="lg"
            >
              <HStack justify="space-between" mb={2}>
                <Text fontWeight="700" color="brand.gold">
                  {member.username}
                </Text>
                <Badge
                  bg="rgba(3, 159, 190, 0.14)"
                  color={
                    member.status === "synced" ? "brand.cyan" : "brand.muted"
                  }
                  borderRadius="full"
                  px={2.5}
                  fontSize="xs"
                >
                  {member.status.replace("_", " ").toUpperCase()}
                </Badge>
              </HStack>

              {member.status === "unlinked" && (
                <Text color="brand.muted" fontSize="sm">
                  Steam not linked yet.
                </Text>
              )}
              {member.status === "pending_sync" && (
                <Text color="brand.muted" fontSize="sm">
                  Linked — waiting for first playtime sync.
                </Text>
              )}
              {member.status === "private" && (
                <Text color="brand.muted" fontSize="sm">
                  Steam Game Details are set to Private.
                </Text>
              )}
              {member.status === "synced" && member.games.length === 0 && (
                <Text color="brand.muted" fontSize="sm">
                  No Steam playtime recorded yet.
                </Text>
              )}
              {member.status === "synced" && member.games.length > 0 && (
                <VStack align="stretch" gap={1.5} mt={2}>
                  {member.games.slice(0, 5).map((g) => (
                    <HStack
                      key={g.appId}
                      {...listRowProps}
                      justify="space-between"
                    >
                      <Text fontSize="sm" fontWeight="500">
                        {g.name}
                      </Text>
                      <Text fontSize="xs" color="brand.cyan" fontWeight="700">
                        {g.weeklyMinutes > 0
                          ? `${formatHours(g.weeklyMinutes)} this week`
                          : `${formatHours(g.totalMinutes)} total`}
                      </Text>
                    </HStack>
                  ))}
                </VStack>
              )}
            </Box>
          ))}
        </VStack>
      )}
    </Box>
  );
}
