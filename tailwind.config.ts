import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F7F4EC",
        card: "#FFFFFF",
        ink: "#201A12",
        muted: "#7C6F58",
        line: "#E3DCC8",
        cobalt: "#7A5C15",
        cobaltDark: "#5E4610",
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
        soft: "0 8px 30px rgba(32,26,18,0.08)",
        pop: "0 12px 40px rgba(122,92,21,0.28)"
      }
    }
  },
  plugins: []
};
export default config;
