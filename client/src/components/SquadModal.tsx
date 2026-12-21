import { Dialog, Portal, type DialogContentProps } from "@chakra-ui/react";
import type { ReactNode } from "react";

interface SquadModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  maxW?: DialogContentProps["maxW"];
  borderColor?: string;
  headerMedia?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export default function SquadModal({
  open,
  onClose,
  title,
  maxW = { base: "95vw", sm: "440px" },
  borderColor = "brand.border",
  headerMedia,
  children,
  footer,
}: SquadModalProps) {
  return (
    <Dialog.Root
      open={open}
      placement="center"
      onOpenChange={(e) => {
        if (!e.open) onClose();
      }}
    >
      <Portal>
        <Dialog.Backdrop
          bg="rgba(0, 0, 0, 0.82)"
          backdropFilter="blur(6px)"
          zIndex={1400}
        />
        <Dialog.Positioner p={4} zIndex={1500}>
          <Dialog.Content
            bg="brand.surface"
            color="brand.text"
            borderWidth="1px"
            borderColor={borderColor}
            borderRadius="xl"
            overflow="hidden"
            w="100%"
            maxW={maxW}
            maxH="90vh"
            display="flex"
            flexDirection="column"
            boxShadow="0 20px 60px rgba(0, 0, 0, 0.9), 0 0 30px rgba(3, 159, 190, 0.25)"
          >
            {headerMedia}
            {title && (
              <Dialog.Header pb={1}>
                <Dialog.Title fontSize={{ base: "lg", sm: "xl" }}>
                  {title}
                </Dialog.Title>
              </Dialog.Header>
            )}
            <Dialog.Body overflowY="auto">{children}</Dialog.Body>
            {footer && (
              <Dialog.Footer gap={2} flexWrap="wrap">
                {footer}
              </Dialog.Footer>
            )}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
