import { Box, Container, HStack, Text, VStack } from "@chakra-ui/react";

declare const __APP_VERSION__: string;

export default function Footer() {
  const version = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.1.0";

  return (
    <Box
      as="footer"
      borderTopWidth="1px"
      borderColor="rgba(3, 159, 190, 0.2)"
      bg="rgba(0, 0, 0, 0.65)"
      py={5}
      mt={10}
      position="relative"
      zIndex={1}
    >
      <Container maxW="7xl" px={{ base: 4, md: 8 }}>
        <VStack gap={2} align="center" textAlign="center">
          <HStack gap={2} flexWrap="wrap" justify="center">
            <Text
              fontSize="xs"
              fontWeight="700"
              letterSpacing="0.08em"
              color="brand.text"
            >
              SQUAD
              <Box as="span" color="brand.cyan">
                FOLD
              </Box>
            </Text>
            <Text fontSize="xs" color="brand.gold" fontWeight="700">
              v{version}
            </Text>
            <Text fontSize="xs" color="brand.muted">
              · © {new Date().getFullYear()} SquadFold · ISC License
            </Text>
          </HStack>

          <Text fontSize="2xs" color="brand.muted" maxW="640px">
            Powered by Steam Web API (not affiliated with Valve Corporation).
            Twitch chat integration via tmi.js. Trivia &amp; category data via
            Open Trivia DB, Datamuse &amp; SteamSpy.
          </Text>
        </VStack>
      </Container>
    </Box>
  );
}
