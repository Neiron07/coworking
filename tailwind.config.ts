import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4F6FB",
        card: "#FFFFFF",
        ink: "#0B1B33",
        muted: "#5B6B85",
        line: "#D9E0EE",
        cobalt: "#2743E3",
        cobaltDark: "#1B31B5",
        mint: "#12A76C",
        mintSoft: "#E2F6EC",
        coral: "#EF4166",
        coralSoft: "#FDE7ED",
        amber: "#B7791F"
      },
      fontFamily: {
        display: ["Unbounded", "sans-serif"],
        body: ["Manrope", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"]
      },
      boxShadow: {
        soft: "0 8px 30px rgba(11,27,51,0.08)",
        pop: "0 12px 40px rgba(39,67,227,0.18)"
      }
    }
  },
  plugins: []
};
export default config;
