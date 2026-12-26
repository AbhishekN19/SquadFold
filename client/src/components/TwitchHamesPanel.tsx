import {
  Badge,
  Box,
  Button,
  Grid,
  GridItem,
  Heading,
  HStack,
  Image,
  Input,
  SimpleGrid,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTwitch } from "../features/twitch";
import {
  goldButtonProps,
  listRowProps,
  outlineButtonProps,
  primaryButtonProps,
  squadCardProps,
  squadInputProps,
} from "../theme";

function steamImg(appId: number) {
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
}

function steamImgFallback(appId: number) {
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`;
}

export default function TwitchGamesPanel({
  activeGameSlug,
}: {
  activeGameSlug?: "tugofwar" | "higherlower" | "wordscramble";
}) {
  const navigate = useNavigate();
  const {
    room,
    error,
    linkedChannel,
    lifetimeLeaderboard,
    isConnecting,
    isStarting,
    isAdvancing,
    isLinking,
    connect,
    disconnect,
    startGame,
    stopGame,
    pickHigherLower,
    nextHigherLowerTurn,
    togglePause,
    linkChannel,
    unlinkChannel,
  } = useTwitch();

  const [channelInput, setChannelInput] = useState("");

  async function handleConnect(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = channelInput.trim() || linkedChannel || "";
    if (!target) return;
    await connect(target);
  }

  const game = room.game;

  return (
    <VStack align="stretch" gap={6}>
      <Box {...squadCardProps}>
        <HStack justify="space-between" flexWrap="wrap" gap={4}>
          <Box>
            <Heading size="md" letterSpacing="0.04em" textTransform="uppercase">
              Twitch Chat{" "}
              <Box as="span" color="brand.cyan">
                Arcade
              </Box>
            </Heading>
            <Text color="brand.muted" fontSize="sm">
              Connect any public Twitch channel to play live downtime games with
              chat.
            </Text>
          </Box>

          {room.connected ? (
            <HStack gap={3}>
              <Badge
                bg="rgba(3, 159, 190, 0.16)"
                color="brand.cyan"
                borderWidth="1px"
                borderColor="brand.cyan"
                borderRadius="full"
                px={3}
                py={1}
              >
                LIVE · #{room.channel}
              </Badge>
              <Button {...outlineButtonProps} size="sm" onClick={disconnect}>
                Disconnect
              </Button>
            </HStack>
          ) : (
            <HStack gap={2} flexWrap="wrap">
              {linkedChannel && (
                <Button
                  {...primaryButtonProps}
                  size="sm"
                  loading={isConnecting}
                  onClick={() => connect(linkedChannel)}
                >
                  CONNECT #{linkedChannel.toUpperCase()}
                </Button>
              )}
              <form onSubmit={handleConnect}>
                <HStack gap={2}>
                  <Input
                    {...squadInputProps}
                    size="sm"
                    w={{ base: "160px", sm: "210px" }}
                    placeholder={
                      linkedChannel
                        ? `Or other channel...`
                        : "Twitch channel (e.g. shroud)"
                    }
                    value={channelInput}
                    onChange={(e) => setChannelInput(e.target.value)}
                    required={!linkedChannel}
                  />
                  <Button
                    {...goldButtonProps}
                    size="sm"
                    type="submit"
                    loading={isConnecting}
                  >
                    CONNECT
                  </Button>
                  {channelInput.trim() && (
                    <Button
                      {...outlineButtonProps}
                      size="sm"
                      loading={isLinking}
                      onClick={() => linkChannel(channelInput)}
                    >
                      Save Link
                    </Button>
                  )}
                </HStack>
              </form>
              {linkedChannel && (
                <Button
                  {...outlineButtonProps}
                  size="sm"
                  onClick={unlinkChannel}
                >
                  Unlink #{linkedChannel}
                </Button>
              )}
            </HStack>
          )}
        </HStack>

        {error && (
          <Text color="#FF5C77" fontSize="sm" mt={3}>
            {error}
          </Text>
        )}

        {room.connected && (
          <SimpleGrid columns={{ base: 1, md: 3 }} gap={3} mt={5}>
            <Button
              {...primaryButtonProps}
              h="auto"
              py={3}
              borderWidth={activeGameSlug === "tugofwar" ? "2px" : undefined}
              borderColor={
                activeGameSlug === "tugofwar" ? "brand.gold" : undefined
              }
              loading={isStarting}
              onClick={() => {
                navigate("/quiz/twitch/tugofwar");
                void startGame("tug_of_war");
              }}
            >
              <VStack gap={0.5}>
                <Text fontWeight="700">CHAT TUG-OF-WAR</Text>
                <Text fontSize="2xs" opacity={0.85}>
                  !left / !right · Category Word Battle
                </Text>
              </VStack>
            </Button>

            <Button
              {...goldButtonProps}
              h="auto"
              py={3}
              borderWidth={activeGameSlug === "higherlower" ? "2px" : undefined}
              borderColor={
                activeGameSlug === "higherlower" ? "brand.cyan" : undefined
              }
              loading={isStarting}
              onClick={() => {
                navigate("/quiz/twitch/higherlower");
                void startGame("higher_lower");
              }}
            >
              <VStack gap={0.5}>
                <Text fontWeight="700">HIGHER OR LOWER</Text>
                <Text fontSize="2xs" opacity={0.85}>
                  5 Turns · Live Steam Players
                </Text>
              </VStack>
            </Button>

            <Button
              {...outlineButtonProps}
              h="auto"
              py={3}
              borderWidth={activeGameSlug === "wordscramble" ? "2px" : undefined}
              borderColor={
                activeGameSlug === "wordscramble" ? "brand.cyan" : undefined
              }
              loading={isStarting}
              onClick={() => {
                navigate("/quiz/twitch/wordscramble");
                void startGame("word_scramble");
              }}
            >
              <VStack gap={0.5}>
                <Text fontWeight="700" color="brand.text">
                  WORD SCRAMBLE
                </Text>
                <Text fontSize="2xs" color="brand.muted">
                  Type the Steam title first · 30s
                </Text>
              </VStack>
            </Button>
          </SimpleGrid>
        )}
      </Box>

      {(room.connected || linkedChannel) && (
        <Grid
          templateColumns={{ base: "1fr", lg: "1.35fr 1fr" }}
          gap={6}
          alignItems="start"
        >
          <GridItem minW={0}>
            <Box {...squadCardProps} minH="320px">
              {!room.connected ? (
                <VStack justify="center" minH="260px" textAlign="center" gap={2}>
                  <Heading size="md" color="brand.cyan">
                    READY TO GO LIVE ON #{linkedChannel?.toUpperCase()}
                  </Heading>
                  <Text color="brand.muted" fontSize="sm">
                    Click CONNECT #{linkedChannel?.toUpperCase()} above to start
                    hosting chat games!
                  </Text>
                </VStack>
              ) : !game ? (
                <VStack
                  justify="center"
                  minH="260px"
                  textAlign="center"
                  gap={2}
                >
                  <Heading size="md" color="brand.gold">
                    PICK A GAME ABOVE TO START
                  </Heading>
                  <Text color="brand.muted" fontSize="sm">
                    Chat commands will appear on screen in real time as viewers
                    type in #{room.channel}.
                  </Text>
                </VStack>
              ) : (
                <VStack align="stretch" gap={4}>
                  <HStack justify="space-between">
                    <Badge
                      bg="rgba(244, 175, 27, 0.16)"
                      color="brand.gold"
                      borderRadius="full"
                      px={3}
                      py={1}
                    >
                      {game.type.replace(/_/g, " ").toUpperCase()}
                    </Badge>
                    <HStack gap={2}>
                      <Badge
                        bg="rgba(3, 159, 190, 0.16)"
                        color="brand.cyan"
                        borderRadius="full"
                        px={3}
                        py={1}
                      >
                        {game.type === "higher_lower"
                          ? `TURN ${game.turn} / ${game.maxTurns}`
                          : game.type === "tug_of_war" && game.paused
                            ? `⏸ ${game.secondsLeft}s`
                            : `⏱ ${game.secondsLeft}s`}
                      </Badge>
                      {game.status === "running" &&
                        game.type === "tug_of_war" && (
                          <>
                            <Button
                              {...outlineButtonProps}
                              size="xs"
                              onClick={togglePause}
                            >
                              {game.paused ? "Resume" : "Pause"}
                            </Button>
                            <Button
                              {...outlineButtonProps}
                              size="xs"
                              loading={isStarting}
                              onClick={() => startGame("tug_of_war")}
                            >
                              Reset
                            </Button>
                          </>
                        )}
                      {game.status === "running" && (
                        <Button
                          {...outlineButtonProps}
                          size="xs"
                          onClick={stopGame}
                        >
                          End
                        </Button>
                      )}
                    </HStack>
                  </HStack>

                  {game.type === "tug_of_war" && (
                    <VStack align="stretch" gap={4} py={2}>
                      {game.phase === "team_select" ? (
                        <Box
                          p={5}
                          bg="brand.void"
                          borderRadius="lg"
                          borderWidth="1px"
                          borderColor="brand.cyan"
                          textAlign="center"
                        >
                          <Heading size="sm" color="brand.gold" mb={2}>
                            TEAM SELECT — PICK YOUR SIDE!
                          </Heading>
                          <Text fontSize="sm" color="brand.muted" mb={4}>
                            Type{" "}
                            <Box as="span" color="brand.cyan" fontWeight="700">
                              !left
                            </Box>{" "}
                            or{" "}
                            <Box as="span" color="brand.gold" fontWeight="700">
                              !right
                            </Box>{" "}
                            in Twitch chat before categories are revealed!
                          </Text>
                          <SimpleGrid columns={2} gap={4}>
                            <Box
                              p={3}
                              borderRadius="md"
                              borderWidth="1px"
                              borderColor="brand.cyan"
                            >
                              <Text fontWeight="700" color="brand.cyan">
                                LEFT TEAM (!left)
                              </Text>
                              <Text fontSize="xl" fontWeight="700">
                                {game.leftTeamCount} players
                              </Text>
                            </Box>
                            <Box
                              p={3}
                              borderRadius="md"
                              borderWidth="1px"
                              borderColor="brand.gold"
                            >
                              <Text fontWeight="700" color="brand.gold">
                                RIGHT TEAM (!right)
                              </Text>
                              <Text fontSize="xl" fontWeight="700">
                                {game.rightTeamCount} players
                              </Text>
                            </Box>
                          </SimpleGrid>
                        </Box>
                      ) : (
                        <>
                          <SimpleGrid columns={2} gap={4}>
                            <Box
                              p={3}
                              bg="brand.void"
                              borderRadius="lg"
                              borderWidth="1px"
                              borderColor="brand.cyan"
                            >
                              <Text fontSize="xs" color="brand.muted">
                                LEFT CATEGORY ({game.leftTeamCount} players)
                              </Text>
                              <Text
                                fontWeight="700"
                                color="brand.cyan"
                                fontSize="md"
                              >
                                {game.leftCategory.toUpperCase()} —{" "}
                                {game.leftScore} pts
                              </Text>
                            </Box>
                            <Box
                              p={3}
                              bg="brand.void"
                              borderRadius="lg"
                              borderWidth="1px"
                              borderColor="brand.gold"
                              textAlign="right"
                            >
                              <Text fontSize="xs" color="brand.muted">
                                RIGHT CATEGORY ({game.rightTeamCount} players)
                              </Text>
                              <Text
                                fontWeight="700"
                                color="brand.gold"
                                fontSize="md"
                              >
                                {game.rightCategory.toUpperCase()} —{" "}
                                {game.rightScore} pts
                              </Text>
                            </Box>
                          </SimpleGrid>

                          <Box
                            h="24px"
                            bg="brand.gold"
                            borderRadius="full"
                            overflow="hidden"
                            borderWidth="2px"
                            borderColor="brand.border"
                          >
                            <Box
                              h="100%"
                              w={`${Math.max(5, Math.min(95, 50 - game.position / 2))}%`}
                              bg="brand.cyan"
                              transition="width 0.2s ease"
                            />
                          </Box>

                          <SimpleGrid columns={2} gap={4}>
                            <HStack gap={1.5} flexWrap="wrap">
                              {game.leftWords.map((w) => (
                                <Badge
                                  key={w}
                                  bg="rgba(3, 159, 190, 0.16)"
                                  color="brand.cyan"
                                >
                                  {w}
                                </Badge>
                              ))}
                            </HStack>
                            <HStack
                              gap={1.5}
                              flexWrap="wrap"
                              justify="flex-end"
                            >
                              {game.rightWords.map((w) => (
                                <Badge
                                  key={w}
                                  bg="rgba(244, 175, 27, 0.16)"
                                  color="brand.gold"
                                >
                                  {w}
                                </Badge>
                              ))}
                            </HStack>
                          </SimpleGrid>

                          {game.status === "finished" && (
                            <Box
                              p={3}
                              bg="brand.void"
                              borderRadius="lg"
                              textAlign="center"
                              borderWidth="1px"
                              borderColor="brand.gold"
                            >
                              <Text fontWeight="700" color="brand.gold">
                                {game.winner === "DRAW"
                                  ? `IT'S A DRAW! (${game.leftScore} - ${game.rightScore})`
                                  : `${game.winner} TEAM WINS! (${game.leftScore} - ${game.rightScore})`}
                              </Text>
                            </Box>
                          )}
                        </>
                      )}
                    </VStack>
                  )}

                  {game.type === "higher_lower" && (
                    <VStack align="stretch" gap={4}>
                      <HStack justify="space-between" flexWrap="wrap" gap={2}>
                        <Text fontSize="xs" color="brand.muted">
                          Chatters: type exact{" "}
                          <Box as="span" color="brand.cyan" fontWeight="700">
                            !higher
                          </Box>{" "}
                          or{" "}
                          <Box as="span" color="brand.gold" fontWeight="700">
                            !lower
                          </Box>{" "}
                          (1 pick each). Lock &amp; reveal when ready!
                        </Text>
                        <HStack gap={2}>
                          <Badge color="brand.gold" bg="rgba(244, 175, 27, 0.14)">
                            STREAMER: {game.streamerScore}
                          </Badge>
                          <Badge color="brand.cyan" bg="rgba(3, 159, 190, 0.14)">
                            CHAT: {game.chatScore}
                          </Badge>
                        </HStack>
                      </HStack>

                      <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                        <Box
                          p={3}
                          bg="brand.void"
                          borderRadius="lg"
                          borderWidth="1px"
                          borderColor="brand.cyan"
                        >
                          <Image
                            src={steamImg(game.gameA.appId)}
                            onError={(e) => {
                              e.currentTarget.src = steamImgFallback(
                                game.gameA.appId,
                              );
                            }}
                            alt={game.gameA.name}
                            w="100%"
                            h="130px"
                            objectFit="cover"
                            borderRadius="md"
                            mb={2}
                          />
                          <Text fontWeight="700" fontSize="sm">
                            {game.gameA.name}
                          </Text>
                          <Text
                            fontWeight="700"
                            color="brand.cyan"
                            fontSize="lg"
                          >
                            {game.gameA.value.toLocaleString()}
                          </Text>
                          <Text fontSize="xs" color="brand.muted">
                            {game.gameA.label}
                          </Text>
                        </Box>

                        <Box
                          p={3}
                          bg="brand.void"
                          borderRadius="lg"
                          borderWidth="1px"
                          borderColor="brand.gold"
                        >
                          <Image
                            src={steamImg(game.gameB.appId)}
                            onError={(e) => {
                              e.currentTarget.src = steamImgFallback(
                                game.gameB.appId,
                              );
                            }}
                            alt={game.gameB.name}
                            w="100%"
                            h="130px"
                            objectFit="cover"
                            borderRadius="md"
                            mb={2}
                          />
                          <Text fontWeight="700" fontSize="sm">
                            {game.gameB.name}
                          </Text>
                          <Text
                            fontWeight="700"
                            color="brand.gold"
                            fontSize="lg"
                          >
                            {game.phase !== "picking"
                              ? game.gameB.value.toLocaleString()
                              : "???"}
                          </Text>
                          <Text fontSize="xs" color="brand.muted">
                            {game.gameB.label}
                          </Text>
                        </Box>
                      </SimpleGrid>

                      <HStack
                        justify="space-between"
                        fontSize="sm"
                        fontWeight="700"
                      >
                        <Text color="brand.cyan">
                          Chat !higher: {game.higherVotes}
                        </Text>
                        <Text color="brand.gold">
                          Chat !lower: {game.lowerVotes}
                        </Text>
                      </HStack>

                      {game.phase === "picking" ? (
                        <SimpleGrid columns={2} gap={3}>
                          <Button
                            {...primaryButtonProps}
                            onClick={() => pickHigherLower("higher")}
                          >
                            PICK HIGHER ▲
                          </Button>
                          <Button
                            {...goldButtonProps}
                            onClick={() => pickHigherLower("lower")}
                          >
                            PICK LOWER ▼
                          </Button>
                        </SimpleGrid>
                      ) : (
                        <VStack align="stretch" gap={3}>
                          <Box
                            p={3}
                            bg="brand.void"
                            borderRadius="lg"
                            borderWidth="1px"
                            borderColor={
                              game.streamerCorrect ? "brand.cyan" : "#FF5C77"
                            }
                          >
                            <Text
                              fontWeight="700"
                              color={
                                game.streamerCorrect ? "brand.cyan" : "#FF5C77"
                              }
                            >
                              Answer: {game.actualAnswer?.toUpperCase()} —{" "}
                              {game.streamerCorrect
                                ? "You got it right!"
                                : "You missed!"}
                            </Text>
                            <Text fontSize="xs" color="brand.muted" mt={1}>
                              Correct chatters (+25 MVP):{" "}
                              {game.correctChatters.length > 0
                                ? game.correctChatters.join(", ")
                                : "None"}
                            </Text>
                            {game.wrongChatters.length > 0 && (
                              <Text fontSize="xs" color="brand.muted">
                                Missed: {game.wrongChatters.join(", ")}
                              </Text>
                            )}
                          </Box>

                          {game.phase === "revealed" ? (
                            <Button
                              {...goldButtonProps}
                              loading={isAdvancing}
                              onClick={nextHigherLowerTurn}
                            >
                              NEXT TURN ({game.turn + 1} / {game.maxTurns})
                            </Button>
                          ) : (
                            <Box
                              p={3}
                              bg="brand.void"
                              borderRadius="lg"
                              borderWidth="1px"
                              borderColor="brand.gold"
                              textAlign="center"
                            >
                              <Text fontWeight="700" color="brand.gold">
                                MATCH COMPLETE — Streamer {game.streamerScore}{" "}
                                vs Chat {game.chatScore}
                              </Text>
                            </Box>
                          )}
                        </VStack>
                      )}
                    </VStack>
                  )}

                  {game.type === "word_scramble" && (
                    <VStack align="stretch" gap={4} py={2} textAlign="center">
                      <Text fontSize="xs" color="brand.muted">
                        First chatter to type the exact game title wins +100
                        pts!
                      </Text>
                      <Box
                        p={5}
                        bg="brand.void"
                        borderRadius="lg"
                        borderWidth="1px"
                        borderColor="brand.cyan"
                      >
                        <Heading
                          size="xl"
                          letterSpacing="0.16em"
                          color="brand.gold"
                          mb={2}
                        >
                          {game.scrambled}
                        </Heading>
                        <Text
                          fontSize="sm"
                          color="brand.cyan"
                          letterSpacing="0.18em"
                          fontWeight="700"
                        >
                          HINT: {game.hint}
                        </Text>
                      </Box>

                      {game.status === "finished" && (
                        <Box
                          p={3}
                          bg="brand.void"
                          borderRadius="lg"
                          borderWidth="1px"
                          borderColor="brand.gold"
                        >
                          <Text fontWeight="700" color="brand.gold">
                            {game.winner
                              ? `🏆 ${game.winner} solved it! (+100 pts)`
                              : `Time's up! Answer: ${game.answer}`}
                          </Text>
                        </Box>
                      )}
                    </VStack>
                  )}
                </VStack>
              )}
            </Box>
          </GridItem>

          <GridItem minW={0}>
            <VStack align="stretch" gap={6}>
              <Box {...squadCardProps}>
                <Heading
                  size="sm"
                  letterSpacing="0.06em"
                  textTransform="uppercase"
                  mb={3}
                >
                  All-Time Channel{" "}
                  <Box as="span" color="brand.cyan">
                    MVPs
                  </Box>
                </Heading>
                {lifetimeLeaderboard.length === 0 ? (
                  <Text fontSize="sm" color="brand.muted">
                    No lifetime chatter points recorded yet.
                  </Text>
                ) : (
                  <VStack align="stretch" gap={1.5}>
                    {lifetimeLeaderboard.map((entry, idx) => (
                      <HStack
                        key={entry.username}
                        {...listRowProps}
                        justify="space-between"
                      >
                        <Text fontSize="sm" fontWeight="600">
                          #{idx + 1} {entry.username}
                        </Text>
                        <Badge color="brand.cyan" bg="rgba(3, 159, 190, 0.16)">
                          {entry.points} pts
                        </Badge>
                      </HStack>
                    ))}
                  </VStack>
                )}
              </Box>

              {room.connected && (
                <>
                  <Box {...squadCardProps}>
                    <Heading
                      size="sm"
                      letterSpacing="0.06em"
                      textTransform="uppercase"
                      mb={3}
                    >
                      Session{" "}
                      <Box as="span" color="brand.gold">
                        MVPs
                      </Box>
                    </Heading>
                    {room.mvpLeaderboard.length === 0 ? (
                      <Text fontSize="sm" color="brand.muted">
                        No points scored yet this session.
                      </Text>
                    ) : (
                      <VStack align="stretch" gap={1.5}>
                        {room.mvpLeaderboard.map((entry, idx) => (
                          <HStack
                            key={entry.username}
                            {...listRowProps}
                            justify="space-between"
                          >
                            <Text fontSize="sm" fontWeight="600">
                              #{idx + 1} {entry.username}
                            </Text>
                            <Badge
                              color="brand.gold"
                              bg="rgba(244, 175, 27, 0.14)"
                            >
                              {entry.points} pts
                            </Badge>
                          </HStack>
                        ))}
                      </VStack>
                    )}
                  </Box>

                  <Box {...squadCardProps}>
                    <Heading
                      size="sm"
                      letterSpacing="0.06em"
                      textTransform="uppercase"
                      mb={3}
                    >
                      Live{" "}
                      <Box as="span" color="brand.cyan">
                        Chat
                      </Box>
                    </Heading>
                    {room.recentChat.length === 0 ? (
                      <Text fontSize="sm" color="brand.muted">
                        Waiting for messages in #{room.channel}...
                      </Text>
                    ) : (
                      <VStack
                        align="stretch"
                        gap={1.5}
                        maxH="240px"
                        overflowY="auto"
                      >
                        {room.recentChat.map((msg, i) => (
                          <Text key={`${msg.at}-${i}`} fontSize="xs">
                            <Box as="span" color="brand.gold" fontWeight="700">
                              {msg.username}:{" "}
                            </Box>
                            <Box as="span" color="brand.text">
                              {msg.message}
                            </Box>
                          </Text>
                        ))}
                      </VStack>
                    )}
                  </Box>
                </>
              )}
            </VStack>
          </GridItem>
        </Grid>
      )}
    </VStack>
  );
}
