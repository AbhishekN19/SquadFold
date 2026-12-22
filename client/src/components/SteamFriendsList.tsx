import {
  Badge,
  Box,
  Button,
  Heading,
  HStack,
  Image,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState } from "react";
import { useGetSteamFriendsQuery, useSteam } from "../features/steam";
import { listRowProps, outlineButtonProps, squadCardProps } from "../theme";

export default function SteamFriendsList() {
  const { isLinked } = useSteam();
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isError } = useGetSteamFriendsQuery(
    { page, limit: 8 },
    { skip: !isLinked },
  );

  if (!isLinked) return null;

  return (
    <Box {...squadCardProps}>
      <HStack justify="space-between" align="center" mb={1} flexWrap="wrap">
        <Heading size="md" letterSpacing="0.04em" textTransform="uppercase">
          Steam{" "}
          <Box as="span" color="brand.cyan">
            Friends
          </Box>
        </Heading>
        {data && !data.privacyRestricted && (
          <Text fontSize="xs" color="brand.muted">
            {data.total} total · online first
          </Text>
        )}
      </HStack>
      <Text color="brand.muted" fontSize="sm" mb={4}>
        Your Steam friends prioritized by in-game &amp; online status.
      </Text>

      {isLoading ? (
        <Spinner color="brand.cyan" />
      ) : isError || !data ? (
        <Text color="#FF5C77" fontSize="sm">
          Could not load Steam friends.
        </Text>
      ) : data.privacyRestricted ? (
        <Text color="brand.muted" fontSize="sm">
          Your Steam Friends List is set to Private. Set it to Public in Steam
          privacy settings to view it here.
        </Text>
      ) : data.friends.length === 0 ? (
        <Text color="brand.muted" fontSize="sm">
          No Steam friends found.
        </Text>
      ) : (
        <>
          <VStack
            align="stretch"
            gap={2}
            opacity={isFetching ? 0.65 : 1}
            transition="opacity 0.15s ease"
          >
            {data.friends.map((friend) => {
              const isOnline = friend.onlineState > 0;
              return (
                <HStack
                  key={friend.steamId}
                  {...listRowProps}
                  justify="space-between"
                  gap={2}
                >
                  <HStack gap={2.5} minW={0}>
                    <Image
                      src={friend.avatar}
                      alt={friend.personaName}
                      boxSize="32px"
                      borderRadius="full"
                      borderWidth="1px"
                      borderColor={
                        friend.gameExtraInfo
                          ? "brand.gold"
                          : isOnline
                            ? "brand.cyan"
                            : "rgba(148, 163, 184, 0.25)"
                      }
                      flexShrink={0}
                    />
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="600" truncate>
                        {friend.personaName}
                      </Text>
                      <Text
                        fontSize="xs"
                        truncate
                        color={
                          friend.gameExtraInfo
                            ? "brand.gold"
                            : isOnline
                              ? "brand.cyan"
                              : "brand.muted"
                        }
                      >
                        {friend.gameExtraInfo
                          ? `Playing ${friend.gameExtraInfo}`
                          : isOnline
                            ? "Online"
                            : "Offline"}
                      </Text>
                    </Box>
                  </HStack>

                  <Badge
                    flexShrink={0}
                    fontSize="2xs"
                    borderRadius="full"
                    px={2}
                    bg={
                      friend.inSquadFold
                        ? "rgba(3, 159, 190, 0.16)"
                        : "rgba(148, 163, 184, 0.12)"
                    }
                    color={friend.inSquadFold ? "brand.cyan" : "brand.muted"}
                    borderWidth="1px"
                    borderColor={
                      friend.inSquadFold
                        ? "brand.cyan"
                        : "rgba(148, 163, 184, 0.25)"
                    }
                  >
                    {friend.inSquadFold ? "IN SQUADFOLD" : "NOT ON SQUADFOLD"}
                  </Badge>
                </HStack>
              );
            })}
          </VStack>

          {data.totalPages > 1 && (
            <HStack justify="space-between" mt={4}>
              <Button
                {...outlineButtonProps}
                size="xs"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </Button>
              <Text fontSize="xs" color="brand.muted">
                Page {data.page} of {data.totalPages}
              </Text>
              <Button
                {...outlineButtonProps}
                size="xs"
                disabled={page >= data.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(data.totalPages, p + 1))
                }
              >
                Next
              </Button>
            </HStack>
          )}
        </>
      )}
    </Box>
  );
}
