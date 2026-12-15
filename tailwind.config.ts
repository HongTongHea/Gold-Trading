import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
      colors: {
        tv: {
          bg: "var(--tv-bg)",
          canvas: "var(--tv-canvas)",
          surface: "var(--tv-surface)",
          elev: "var(--tv-surface-elev)",
          hover: "var(--tv-hover)",
          border: "var(--tv-border)",
          "border-strong": "var(--tv-border-strong)",
          fg: "var(--tv-fg)",
          "fg-secondary": "var(--tv-fg-secondary)",
          "fg-muted": "var(--tv-fg-muted)",
          accent: "var(--tv-accent)",
          gold: "var(--tv-gold)",
          up: "var(--tv-up)",
          down: "var(--tv-down)",
        },
      },
    },
  },
  plugins: [],
};

export default config;
