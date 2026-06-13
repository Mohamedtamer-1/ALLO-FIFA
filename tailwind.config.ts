import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pitch: {
          DEFAULT: "#0B3D2E",
          light: "#145A42",
        },
        trophy: {
          DEFAULT: "#F5C518",
          dark: "#C9A012",
        },
        electric: {
          DEFAULT: "#00E5FF",
          dark: "#00B8CC",
        },
        midnight: "#0A0E17",
        card: "#141B2D",
        line: "#F4F7FB",
        muted: "#8B95A8",
        success: "#22C55E",
        lock: "#F59E0B",
        live: "#EF4444",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-outfit)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      backgroundImage: {
        "pitch-grid":
          "linear-gradient(rgba(245,197,24,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(245,197,24,0.03) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "40px 40px",
      },
      animation: {
        "pulse-live": "pulse-live 2s ease-in-out infinite",
        "score-flash": "score-flash 0.6s ease-out",
      },
      keyframes: {
        "pulse-live": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        "score-flash": {
          "0%": { backgroundColor: "rgba(0, 229, 255, 0.3)" },
          "100%": { backgroundColor: "transparent" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
