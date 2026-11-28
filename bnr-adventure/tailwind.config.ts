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
        manrope: ["var(--font-manrope)", "sans-serif"],
        bricolage: ["var(--font-bricolage)", "sans-serif"],
        display: ["var(--font-bricolage)", "sans-serif"],
      },
      colors: {
        forest: {
          DEFAULT: "#183a2b",
          deep: "#10271c",
          light: "#29543d",
        },
        sand: {
          DEFAULT: "#f4f0e6",
        },
        moss: {
          DEFAULT: "#d7dfc8",
          light: "#e5eadb",
        },
        clay: {
          DEFAULT: "#c56a43",
          deep: "#a94f31",
        },
        ink: {
          DEFAULT: "#1b241e",
        },
        muted: {
          DEFAULT: "#667068",
        },
      },
    },
  },
  plugins: [],
};
export default config;
