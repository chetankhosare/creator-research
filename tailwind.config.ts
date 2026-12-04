import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#f2f6fb",
          100: "#e3ecf6",
          200: "#c3d6e9",
          300: "#93b5d5",
          400: "#5c8ebc",
          500: "#3a70a3",
          600: "#2b5885",
          700: "#24476c",
          800: "#16324f",
          900: "#0b2038",
          950: "#071527",
        },
        ink: "#111a24",
        paper: "#fbfaf7",
        parchment: "#f4f1ea",
        accent: "#1f65a8",
        line: "#e4e1d8",
      },
      fontFamily: {
        serif: [
          "Iowan Old Style",
          "Palatino Linotype",
          "Palatino",
          "Book Antiqua",
          "Georgia",
          "serif",
        ],
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      letterSpacing: {
        eyebrow: "0.16em",
      },
      boxShadow: {
        card: "0 1px 2px rgba(11, 32, 56, 0.04), 0 8px 24px -18px rgba(11, 32, 56, 0.25)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.4s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
