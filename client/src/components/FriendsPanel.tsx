import {
  Badge,
  Box,
  Button,
  Dialog,
  Heading,
  HStack,
  Input,
  Separator,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState, type SubmitEvent } from "react";
import { useFriends } from "../features/friends";
import {
  goldButtonProps,
  listRowProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
  squadInputProps,
} from "../theme";

function CountBadge({ count }: { count: number }) {
  return (
    <Badge
      bg="rgba(244, 175, 27, 0.16)"
      color="brand.gold"
      borderWidth="1px"
      borderColor="rgba(244, 175, 27, 0.45)"
      borderRadius="full"
      px={2}
      fontSize="xs"
    >
      {count}
    </Badge>
  );
}

export default function FriendsPanel() {
  const {
    friends,
    incomingRequests,
    outgoingRequests,
    isLoading,
    isError,
    isSending,
    isRemoving,
    friendToRemove,
    error,
    success,
    sendRequest,
    acceptRequest,
    removeFriendship,
    openRemoveModal,
    closeRemoveModal,
    confirmRemove,
  } = useFriends();

  const [username, setUsername] = useState("");

  async function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const ok = await sendRequest(username);
    if (ok) setUsername("");
  }

  if (isLoading) return <Spinner mt={6} color="brand.cyan" />;
  if (isError) return <Text color="#FF5C77">Could not load squad.</Text>;

  return (
    <Box {...squadCardProps}>
      <Heading
        size="md"
        letterSpacing="0.04em"
        textTransform="uppercase"
        mb={1}
      >
        Squad{" "}
        <Box as="span" color="brand.cyan">
          Roster
        </Box>
      </Heading>
      <Text color="brand.muted" fontSize="sm" mb={4}>
        Recruit friends by gamertag to sync activity and challenges.
      </Text>

      <form onSubmit={handleSend}>
        <HStack gap={2} mb={3}>
          <Input
            {...squadInputProps}
            placeholder="Enter friend's username..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <Button {...goldButtonProps} type="submit" loading={isSending}>
            RECRUIT
          </Button>
        </HStack>
      </form>

      {error && (
        <Text color="#FF5C77" fontSize="sm" mb={2}>
          {error}
        </Text>
      )}
      {success && (
        <Text color="brand.cyan" fontSize="sm" mb={2} fontWeight="500">
          {success}
        </Text>
      )}

      <VStack align="stretch" gap={5} mt={5}>
        <Box>
          <HStack mb={2.5} gap={2}>
            <Heading size="xs" letterSpacing="0.08em" color="brand.muted">
              INCOMING INVITES
            </Heading>
            <CountBadge count={incomingRequests.length} />
          </HStack>
          {incomingRequests.length === 0 ? (
            <Text color="brand.muted" fontSize="sm">
              No pending invites.
            </Text>
          ) : (
            <VStack align="stretch" gap={2}>
              {incomingRequests.map((req) => (
                <HStack key={req.friendshipId} {...listRowProps} justify="space-between">
                  <Text fontWeight="600">{req.user.username}</Text>
                  <HStack gap={2}>
                    <Button
                      {...primaryButtonProps}
                      size="xs"
                      onClick={() => acceptRequest(req.friendshipId)}
                    >
                      Accept
                    </Button>
                    <Button
                      {...outlineButtonProps}
                      size="xs"
                      onClick={() => removeFriendship(req.friendshipId)}
                    >
                      Decline
                    </Button>
                  </HStack>
                </HStack>
              ))}
            </VStack>
          )}
        </Box>

        <Separator borderColor="rgba(148, 163, 184, 0.15)" />

        <Box>
          <HStack mb={2.5} gap={2}>
            <Heading size="xs" letterSpacing="0.08em" color="brand.muted">
              SENT INVITES
            </Heading>
            <CountBadge count={outgoingRequests.length} />
          </HStack>
          {outgoingRequests.length === 0 ? (
            <Text color="brand.muted" fontSize="sm">
              No outgoing invites.
            </Text>
          ) : (
            <VStack align="stretch" gap={2}>
              {outgoingRequests.map((req) => (
                <HStack key={req.friendshipId} {...listRowProps} justify="space-between">
                  <Text fontWeight="500" color="brand.muted">
                    {req.user.username}
                  </Text>
                  <Button
                    {...outlineButtonProps}
                    size="xs"
                    onClick={() => removeFriendship(req.friendshipId)}
                  >
                    Cancel
                  </Button>
                </HStack>
              ))}
            </VStack>
          )}
        </Box>

        <Separator borderColor="rgba(148, 163, 184, 0.15)" />

        <Box>
          <HStack mb={2.5} gap={2}>
            <Heading size="xs" letterSpacing="0.08em" color="brand.muted">
              ACTIVE SQUAD
            </Heading>
            <CountBadge count={friends.length} />
          </HStack>
          {friends.length === 0 ? (
            <Text color="brand.muted" fontSize="sm">
              Your squad is empty — send an invite above!
            </Text>
          ) : (
            <VStack align="stretch" gap={2}>
              {friends.map((f) => (
                <HStack key={f.friendshipId} {...listRowProps} justify="space-between">
                  <HStack gap={2.5}>
                    <Box
                      w="7px"
                      h="7px"
                      borderRadius="full"
                      bg="brand.cyan"
                      boxShadow="0 0 8px #039FBE"
                    />
                    <Text fontWeight="600">{f.user.username}</Text>
                  </HStack>
                  <Button
                    size="xs"
                    variant="outline"
                    borderColor="rgba(255, 92, 119, 0.4)"
                    color="#FF5C77"
                    _hover={{
                      bg: "rgba(255, 92, 119, 0.12)",
                      borderColor: "#FF5C77",
                    }}
                    onClick={() => openRemoveModal(f)}
                  >
                    Remove
                  </Button>
                </HStack>
              ))}
            </VStack>
          )}
        </Box>
      </VStack>

      <Dialog.Root
        open={Boolean(friendToRemove)}
        onOpenChange={(e) => {
          if (!e.open) closeRemoveModal();
        }}
      >
        <Dialog.Backdrop bg="rgba(0, 0, 0, 0.78)" backdropFilter="blur(4px)" />
        <Dialog.Positioner>
          <Dialog.Content
            bg="brand.surface"
            color="brand.text"
            borderWidth="1px"
            borderColor="brand.border"
            borderRadius="xl"
          >
            <Dialog.Header>
              <Dialog.Title>Drop from squad?</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Text color="brand.muted">
                Are you sure you want to remove{" "}
                <Box as="span" color="brand.gold" fontWeight="700">
                  {friendToRemove?.user.username}
                </Box>{" "}
                from your squad?
              </Text>
            </Dialog.Body>
            <Dialog.Footer>
              <Button {...outlineButtonProps} onClick={closeRemoveModal}>
                Keep
              </Button>
              <Button
                bg="#E11D48"
                color="white"
                fontWeight="700"
                _hover={{ bg: "#F43F5E" }}
                loading={isRemoving}
                onClick={confirmRemove}
              >
                Confirm Remove
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    </Box>
  );
}
