import { Badge, Box, Button, Heading, HStack, Text } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useSteam } from "../features/steam";
import { goldButtonProps, outlineButtonProps, squadCardProps } from "../theme";

const STATUS_MESSAGES: Record<string, { text: string; isError?: boolean }> = {
  linked: { text: "Steam account linked! You're ready to sync playtime." },
  cancelled: { text: "Steam sign-in was cancelled." },
  invalid: {
    text: "Could not verify Steam sign-in. Try again.",
    isError: true,
  },
  taken: {
    text: "That Steam account is already linked to another user.",
    isError: true,
  },
};

export default function SteamCard() {
  const { steamId, isLinked, isUnlinking, linkSteam, unlinkSteam } = useSteam();
  const [statusKey, setStatusKey] = useState<string | null>(() => {
    return new URLSearchParams(window.location.search).get("steam");
  });

  useEffect(() => {
    if (!statusKey) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("steam");
    window.history.replaceState({}, "", url.pathname + url.search);
  }, [statusKey]);

  const statusInfo = statusKey ? STATUS_MESSAGES[statusKey] : null;

  return (
    <Box {...squadCardProps} mb={6}>
      <HStack justify="space-between" align="center" flexWrap="wrap" gap={4}>
        <Box>
          <HStack gap={2} mb={1}>
            <Heading size="md" letterSpacing="0.04em" textTransform="uppercase">
              Steam{" "}
              <Box as="span" color="brand.gold">
                Link
              </Box>
            </Heading>
            <Badge
              bg={
                isLinked
                  ? "rgba(3, 159, 190, 0.16)"
                  : "rgba(148, 163, 184, 0.12)"
              }
              color={isLinked ? "brand.cyan" : "brand.muted"}
              borderWidth="1px"
              borderColor={
                isLinked ? "brand.cyan" : "rgba(148, 163, 184, 0.25)"
              }
              borderRadius="full"
              px={2.5}
              fontSize="xs"
            >
              {isLinked ? "LINKED" : "NOT LINKED"}
            </Badge>
          </HStack>

          <Text color="brand.muted" fontSize="sm">
            {isLinked
              ? `Connected SteamID: ${steamId}`
              : "Connect Steam to share your weekly playtime with your squad."}
          </Text>
        </Box>

        {isLinked ? (
          <Button
            {...outlineButtonProps}
            size="sm"
            loading={isUnlinking}
            onClick={async () => {
              setStatusKey(null);
              await unlinkSteam();
            }}
          >
            Unlink Steam
          </Button>
        ) : (
          <Button {...goldButtonProps} size="sm" onClick={linkSteam}>
            SIGN IN THROUGH STEAM
          </Button>
        )}
      </HStack>

      {statusInfo && (
        <Text
          mt={3}
          fontSize="sm"
          fontWeight="500"
          color={statusInfo.isError ? "#FF5C77" : "brand.cyan"}
        >
          {statusInfo.text}
        </Text>
      )}
    </Box>
  );
}
