import {
  Badge,
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Image,
  Menu,
  Portal,
  Text,
} from "@chakra-ui/react";
import { useAuth } from "../features/auth";
import { useSteam } from "../features/steam";
import { goldButtonProps, outlineButtonProps } from "../theme";

export type NavTab = "home" | "quiz" | "activity" | "friends" | "feed";
export type QuizMode = "global" | "squad" | "twitch";
interface NavbarProps {
  activeTab: NavTab;
  quizMode: QuizMode;
  onSelectTab: (tab: NavTab) => void;
  onSelectQuiz: (mode: QuizMode) => void;
  onOpenAuth: (mode: "login" | "signup") => void;
}

function navButtonStyles(isActive: boolean) {
  return {
    size: "sm" as const,
    variant: "ghost" as const,
    borderRadius: "lg",
    fontWeight: "700",
    letterSpacing: "0.05em",
    color: isActive ? "brand.cyan" : "brand.muted",
    bg: isActive ? "rgba(3, 159, 190, 0.14)" : "transparent",
    borderWidth: "1px",
    borderColor: isActive ? "rgba(3, 159, 190, 0.45)" : "transparent",
    _hover: {
      color: "brand.text",
      bg: "rgba(3, 159, 190, 0.1)",
    },
    transition: "all 0.2s ease",
  };
}

export default function Navbar({
  activeTab,
  quizMode,
  onSelectTab,
  onSelectQuiz,
  onOpenAuth,
}: NavbarProps) {
  const { user, logout } = useAuth();
  const { isLinked, linkSteam, unlinkSteam, isUnlinking } = useSteam();

  const initial = user ? user.username.charAt(0).toUpperCase() : "?";

  return (
    <Box
      as="header"
      position="sticky"
      top={0}
      zIndex={100}
      bg="rgba(0, 0, 0, 0.84)"
      backdropFilter="blur(14px)"
      borderBottomWidth="1px"
      borderColor="rgba(3, 159, 190, 0.28)"
      boxShadow="0 8px 30px rgba(0, 0, 0, 0.7)"
    >
      <Container maxW="7xl" px={{ base: 4, md: 8 }} py={3}>
        <HStack justify="space-between" gap={4} flexWrap="wrap">
          <HStack
            gap={2}
            cursor="pointer"
            onClick={() => onSelectTab("home")}
            _hover={{ opacity: 0.9 }}
          >
            <Heading
              size="lg"
              fontWeight="700"
              letterSpacing="-0.03em"
              color="brand.text"
            >
              SQUAD
              <Box as="span" color="brand.cyan">
                FOLD
              </Box>
            </Heading>
            <Box
              w="7px"
              h="7px"
              borderRadius="full"
              bg="brand.gold"
              animation="pulseGlow"
            />
          </HStack>

          <HStack gap={1.5} flexWrap="wrap">
            <Button
              {...navButtonStyles(activeTab === "home")}
              onClick={() => onSelectTab("home")}
            >
              HOME
            </Button>

            <Menu.Root>
              <Menu.Trigger asChild>
                <Button {...navButtonStyles(activeTab === "quiz")}>
                  QUIZ ▾
                </Button>
              </Menu.Trigger>
              <Portal>
                <Menu.Positioner zIndex={1200}>
                  <Menu.Content
                    bg="brand.surface"
                    borderWidth="1px"
                    borderColor="brand.border"
                    borderRadius="xl"
                    p={1.5}
                    minW="210px"
                    boxShadow="0 16px 40px rgba(0, 0, 0, 0.85)"
                  >
                    <Menu.Item
                      value="global"
                      borderRadius="lg"
                      px={3}
                      py={2}
                      cursor="pointer"
                      bg={
                        activeTab === "quiz" && quizMode === "global"
                          ? "rgba(3, 159, 190, 0.16)"
                          : "transparent"
                      }
                      color={
                        activeTab === "quiz" && quizMode === "global"
                          ? "brand.cyan"
                          : "brand.text"
                      }
                      _hover={{ bg: "rgba(3, 159, 190, 0.12)" }}
                      onClick={() => onSelectQuiz("global")}
                    >
                      <Box>
                        <Text fontSize="sm" fontWeight="700">
                          Global Daily Sprint
                        </Text>
                        <Text fontSize="xs" color="brand.muted">
                          3-question gaming trivia
                        </Text>
                      </Box>
                    </Menu.Item>
                    <Menu.Item
                      value="twitch"
                      borderRadius="lg"
                      px={3}
                      py={2}
                      mt={1}
                      cursor="pointer"
                      bg={
                        activeTab === "quiz" && quizMode === "twitch"
                          ? "rgba(3, 159, 190, 0.16)"
                          : "transparent"
                      }
                      color={
                        activeTab === "quiz" && quizMode === "twitch"
                          ? "brand.cyan"
                          : "brand.text"
                      }
                      _hover={{ bg: "rgba(3, 159, 190, 0.12)" }}
                      onClick={() => onSelectQuiz("twitch")}
                    >
                      <Box>
                        <Text fontSize="sm" fontWeight="700">
                          Twitch Chat Arcade
                        </Text>
                        <Text fontSize="xs" color="brand.muted">
                          Tug-of-War, Higher/Lower &amp; Scramble
                        </Text>
                      </Box>
                    </Menu.Item>

                    <Menu.Item
                      value="squad"
                      borderRadius="lg"
                      px={3}
                      py={2}
                      mt={1}
                      cursor="pointer"
                      bg={
                        activeTab === "quiz" && quizMode === "squad"
                          ? "rgba(244, 175, 27, 0.16)"
                          : "transparent"
                      }
                      color={
                        activeTab === "quiz" && quizMode === "squad"
                          ? "brand.gold"
                          : "brand.text"
                      }
                      _hover={{ bg: "rgba(244, 175, 27, 0.12)" }}
                      onClick={() => onSelectQuiz("squad")}
                    >
                      <Box>
                        <Text fontSize="sm" fontWeight="700">
                          Know Your Squad
                        </Text>
                        <Text fontSize="xs" color="brand.muted">
                          Blurred banners &amp; friend stats
                        </Text>
                      </Box>
                    </Menu.Item>
                  </Menu.Content>
                </Menu.Positioner>
              </Portal>
            </Menu.Root>

            <Button
              {...navButtonStyles(activeTab === "activity")}
              onClick={() => onSelectTab("activity")}
            >
              MY ACTIVITY
            </Button>

            <Button
              {...navButtonStyles(activeTab === "friends")}
              onClick={() => onSelectTab("friends")}
            >
              FRIENDS
            </Button>
          </HStack>

          {user ? (
            <Menu.Root positioning={{ placement: "bottom-end" }}>
              <Menu.Trigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  px={2.5}
                  py={1.5}
                  h="auto"
                  borderRadius="full"
                  bg="brand.surface"
                  borderWidth="1px"
                  borderColor="brand.border"
                  _hover={{
                    borderColor: "brand.cyan",
                    bg: "brand.surfaceHover",
                  }}
                >
                  <HStack gap={2.5}>
                    {user.steamAvatar ? (
                      <Image
                        src={user.steamAvatar}
                        alt={user.username}
                        boxSize="28px"
                        borderRadius="full"
                        borderWidth="1.5px"
                        borderColor="brand.cyan"
                      />
                    ) : (
                      <Box
                        w="28px"
                        h="28px"
                        borderRadius="full"
                        bg="rgba(3, 159, 190, 0.2)"
                        borderWidth="1.5px"
                        borderColor="brand.cyan"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        fontSize="xs"
                        fontWeight="700"
                        color="brand.gold"
                      >
                        {initial}
                      </Box>
                    )}
                    <Text fontSize="sm" fontWeight="700" color="brand.text">
                      {user.username}
                    </Text>
                    <Box
                      w="7px"
                      h="7px"
                      borderRadius="full"
                      bg="brand.cyan"
                      boxShadow="0 0 8px #039FBE"
                    />
                  </HStack>
                </Button>
              </Menu.Trigger>

              <Portal>
                <Menu.Positioner zIndex={1200}>
                  <Menu.Content
                    bg="brand.surface"
                    borderWidth="1px"
                    borderColor="brand.border"
                    borderRadius="xl"
                    p={3}
                    minW="240px"
                    boxShadow="0 16px 40px rgba(0, 0, 0, 0.85)"
                  >
                    <Box mb={3} px={1}>
                      <HStack justify="space-between" mb={0.5}>
                        <Text fontWeight="700" fontSize="sm" color="brand.gold">
                          {user.username}
                        </Text>
                        <Badge
                          bg={
                            isLinked
                              ? "rgba(3, 159, 190, 0.16)"
                              : "rgba(148, 163, 184, 0.14)"
                          }
                          color={isLinked ? "brand.cyan" : "brand.muted"}
                          borderRadius="full"
                          fontSize="2xs"
                          px={2}
                        >
                          {isLinked ? "STEAM LINKED" : "NO STEAM"}
                        </Badge>
                      </HStack>
                      <Text fontSize="xs" color="brand.muted" truncate>
                        {user.email}
                      </Text>
                    </Box>

                    {isLinked ? (
                      <Menu.Item
                        value="unlink-steam"
                        borderRadius="lg"
                        px={3}
                        py={2}
                        cursor="pointer"
                        color="brand.text"
                        _hover={{ bg: "rgba(3, 159, 190, 0.12)" }}
                        disabled={isUnlinking}
                        onClick={() => unlinkSteam()}
                      >
                        Unlink Steam Account
                      </Menu.Item>
                    ) : (
                      <Menu.Item
                        value="link-steam"
                        borderRadius="lg"
                        px={3}
                        py={2}
                        cursor="pointer"
                        color="brand.gold"
                        fontWeight="600"
                        _hover={{ bg: "rgba(244, 175, 27, 0.12)" }}
                        onClick={linkSteam}
                      >
                        Link Steam Account ↗
                      </Menu.Item>
                    )}

                    <Menu.Item
                      value="logout"
                      borderRadius="lg"
                      px={3}
                      py={2}
                      mt={1}
                      cursor="pointer"
                      color="#FF5C77"
                      fontWeight="600"
                      _hover={{ bg: "rgba(255, 92, 119, 0.12)" }}
                      onClick={() => logout()}
                    >
                      Jack Out
                    </Menu.Item>
                  </Menu.Content>
                </Menu.Positioner>
              </Portal>
            </Menu.Root>
          ) : (
            <HStack gap={2}>
              <Button
                {...outlineButtonProps}
                size="sm"
                onClick={() => onOpenAuth("login")}
              >
                LOG IN
              </Button>
              <Button
                {...goldButtonProps}
                size="sm"
                onClick={() => onOpenAuth("signup")}
              >
                SIGN UP
              </Button>
            </HStack>
          )}
        </HStack>
      </Container>
    </Box>
  );
}
