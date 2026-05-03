import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx,js,jsx,mdx}"],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: { "2xl": "1280px" },
    },
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0B0F19",
          elevated: "#111827",
          glass: "rgba(17,24,39,0.6)",
        },
        border: {
          DEFAULT: "rgba(255,255,255,0.08)",
          strong: "rgba(255,255,255,0.16)",
        },
        accent: {
          from: "#7c3aed",
          to: "#3b82f6",
          DEFAULT: "#8b5cf6",
        },
        muted: {
          DEFAULT: "#6b7280",
          fg: "#9ca3af",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      backgroundImage: {
        "accent-gradient":
          "linear-gradient(135deg, #7c3aed 0%, #3b82f6 100%)",
        "hero-radial":
          "radial-gradient(ellipse at top, rgba(124,58,237,0.20), transparent 60%)",
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(124,58,237,0.55)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out both",
        shimmer: "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
