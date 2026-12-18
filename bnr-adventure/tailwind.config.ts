import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/frontend/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/shared/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  // Hover styles only where a mouse exists, so they don't stick after a tap.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      // Phones get an app-style layout (see MobileShell and globals.css). Larger screens are untouched.
      // `screen` keeps printed pages, which are also narrow, on the desktop styles.
      screens: { phone: { raw: "screen and (max-width: 768px)" } },
      // The smallest sizes step up on phones; values live in globals.css.
      fontSize: {
        "2xs": "var(--text-2xs)",
        xs: ["var(--text-xs)", { lineHeight: "var(--leading-xs)" }],
        sm: ["var(--text-sm)", { lineHeight: "var(--leading-sm)" }],
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        // Legacy names still used in markup: manrope = body/UI font, bricolage = display font.
        manrope: ["var(--font-sans)", "system-ui", "sans-serif"],
        bricolage: ["var(--font-display)", "system-ui", "sans-serif"],
      },
      // Layered shadows: tight contact shadow + soft ambient shadow, tinted to forest.
      boxShadow: {
        sm: "0 1px 2px rgb(16 39 28 / 0.06), 0 2px 8px -2px rgb(16 39 28 / 0.06)",
        DEFAULT: "0 1px 2px rgb(16 39 28 / 0.08), 0 4px 12px -4px rgb(16 39 28 / 0.08)",
        md: "0 1px 3px rgb(16 39 28 / 0.08), 0 8px 20px -6px rgb(16 39 28 / 0.10)",
        lg: "0 2px 4px rgb(16 39 28 / 0.08), 0 16px 32px -8px rgb(16 39 28 / 0.12)",
        xl: "0 2px 6px rgb(16 39 28 / 0.10), 0 24px 48px -12px rgb(16 39 28 / 0.16)",
      },
      colors: {
        // Grays tinted cool-green toward the forest palette instead of pure neutral.
        gray: {
          50: "#f6f8f7", 100: "#eceff0", 200: "#dce1e1", 300: "#c3cacb", 400: "#949d9f",
          500: "#6b7577", 600: "#525b5e", 700: "#3f4749", 800: "#283032", 900: "#171d1f",
        },
        forest: {
          DEFAULT: "#183a2b",
          deep: "#10271c",
          light: "#29543d",
          night: "#14251c",
        },
        // Page backgrounds: soft mist (faint green-gray), replaced the old beige #f4f0e6 / #faf8f5.
        sand: {
          DEFAULT: "#f3f5f3",
          light: "#f9faf9",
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
        // Status hues toned to sit inside the forest/sand/clay palette.
        // Overrides Tailwind's defaults so existing emerald/amber/rose classes inherit them.
        emerald: {
          50: "#eef3ea", 100: "#dde7d5", 200: "#c2d4b5", 300: "#9fbb8c", 400: "#7a9f66",
          500: "#5c8449", 600: "#476b38", 700: "#38552d", 800: "#2c4324", 900: "#22351c",
        },
        amber: {
          50: "#f8f1e3", 100: "#f0e2c4", 200: "#e3cb98", 300: "#d4b06a", 400: "#c49647",
          500: "#ad7f33", 600: "#8f6727", 700: "#725220", 800: "#5a411a", 900: "#473415",
        },
        rose: {
          50: "#f8ece8", 100: "#f1d8d0", 200: "#e4b6a8", 300: "#d38f7c", 400: "#c06c57",
          500: "#a8533f", 600: "#8e4232", 700: "#743529", 800: "#5c2b22", 900: "#4a231c",
        },
      },
    },
  },
  plugins: [],
};
export default config;
