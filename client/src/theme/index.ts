import {
  createSystem,
  defaultConfig,
  defineConfig,
  type BoxProps,
  type ButtonProps,
  type InputProps,
  type StackProps,
} from "@chakra-ui/react";

const config = defineConfig({
  globalCss: {
    "html, body": {
      bg: "#000000",
      color: "#F8FAFC",
      fontFamily: "body",
      minHeight: "100vh",
      overflowX: "hidden",
    },
    "::selection": {
      bg: "#039FBE",
      color: "#000000",
    },
  },
  theme: {
    keyframes: {
      fadeSlideUp: {
        from: { opacity: "0", transform: "translateY(14px)" },
        to: { opacity: "1", transform: "translateY(0)" },
      },
      pulseGlow: {
        "0%, 100%": {
          boxShadow: "0 0 0 0 rgba(3, 159, 190, 0.55)",
          opacity: "1",
        },
        "50%": {
          boxShadow: "0 0 14px 3px rgba(244, 175, 27, 0.45)",
          opacity: "0.85",
        },
      },
      floatSlow: {
        "0%, 100%": { transform: "translate(0px, 0px) scale(1)" },
        "50%": { transform: "translate(12px, -16px) scale(1.06)" },
      },
      shimmerBar: {
        "0%": { backgroundPosition: "0% 50%" },
        "100%": { backgroundPosition: "200% 50%" },
      },
    },
    tokens: {
      fonts: {
        heading: { value: "'Space Grotesk', system-ui, sans-serif" },
        body: { value: "'Inter', system-ui, sans-serif" },
      },
      colors: {
        brand: {
          void: { value: "#000000" },
          surface: { value: "#0A0E14" },
          surfaceHover: { value: "#111923" },
          cyan: { value: "#039FBE" },
          gold: { value: "#F4AF1B" },
          text: { value: "#F8FAFC" },
          muted: { value: "#94A3B8" },
          border: { value: "rgba(3, 159, 190, 0.3)" },
        },
      },
      animations: {
        fadeSlideUp: {
          value: "fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        },
        pulseGlow: { value: "pulseGlow 2.6s ease-in-out infinite" },
        floatSlow: { value: "floatSlow 9s ease-in-out infinite" },
        shimmerBar: { value: "shimmerBar 4s linear infinite" },
      },
    },
  },
});

export const squadSystem = createSystem(defaultConfig, config);

/**
 * Standardized reusable style presets for all SquadFold features.
 */
export const squadCardProps: BoxProps = {
  bg: "brand.surface",
  borderWidth: "1px",
  borderColor: "brand.border",
  borderRadius: "xl",
  p: 6,
  position: "relative",
  overflow: "hidden",
  boxShadow: "0 16px 40px rgba(0, 0, 0, 0.75)",
  animation: "fadeSlideUp",
};

export const squadInputProps: InputProps = {
  bg: "brand.void",
  color: "brand.text",
  borderWidth: "1px",
  borderColor: "rgba(148, 163, 184, 0.25)",
  borderRadius: "lg",
  _placeholder: { color: "brand.muted" },
  _hover: { borderColor: "brand.cyan" },
  _focusVisible: {
    borderColor: "brand.cyan",
    boxShadow: "0 0 0 1px #039FBE, 0 0 16px rgba(3, 159, 190, 0.28)",
    outline: "none",
  },
  transition: "all 0.2s ease",
};

export const primaryButtonProps: ButtonProps = {
  bg: "brand.cyan",
  color: "brand.void",
  fontWeight: "700",
  letterSpacing: "0.03em",
  borderRadius: "lg",
  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
  _hover: {
    bg: "#05B4D8",
    transform: "translateY(-1px)",
    boxShadow: "0 0 20px rgba(3, 159, 190, 0.55)",
  },
  _active: { transform: "translateY(0)" },
};

export const goldButtonProps: ButtonProps = {
  bg: "brand.gold",
  color: "brand.void",
  fontWeight: "700",
  letterSpacing: "0.03em",
  borderRadius: "lg",
  transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
  _hover: {
    bg: "#FFBE33",
    transform: "translateY(-1px)",
    boxShadow: "0 0 20px rgba(244, 175, 27, 0.5)",
  },
  _active: { transform: "translateY(0)" },
};

export const outlineButtonProps: ButtonProps = {
  variant: "outline",
  borderColor: "brand.border",
  color: "brand.text",
  borderRadius: "lg",
  transition: "all 0.2s ease",
  _hover: {
    borderColor: "brand.cyan",
    bg: "rgba(3, 159, 190, 0.12)",
    transform: "translateY(-1px)",
  },
};

export const listRowProps: StackProps = {
  bg: "brand.void",
  borderWidth: "1px",
  borderColor: "rgba(148, 163, 184, 0.15)",
  borderRadius: "lg",
  px: 3.5,
  py: 2.5,
  transition: "all 0.2s ease",
  _hover: {
    bg: "brand.surfaceHover",
    borderColor: "brand.cyan",
    transform: "translateX(3px)",
  },
};
