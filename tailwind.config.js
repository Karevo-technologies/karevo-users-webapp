/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // shadcn-ish tokens (used by our component classNames)
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },

        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        "muted-foreground": "hsl(var(--muted-foreground))",

        // Karevo brand purple (#3B00C5 = brand-600), shared with the clinic and admin dashboards and the website.
        brand: {
          50: "#f4f0ff",
          100: "#ebe3ff",
          200: "#d8c9ff",
          300: "#bca3ff",
          400: "#9a72ff",
          500: "#7640f5",
          600: "#3b00c5",
          700: "#3200a6",
          800: "#290087",
          900: "#21006b",
          950: "#14003f",
          DEFAULT: "#3b00c5",
        },
        success: { DEFAULT: "hsl(var(--success))", soft: "hsl(var(--success-soft))" },
        warning: { DEFAULT: "hsl(var(--warning))", soft: "hsl(var(--warning-soft))" },
        danger: { DEFAULT: "hsl(var(--danger))", soft: "hsl(var(--danger-soft))" },

        // Karevo shell tokens
        paper: "hsl(var(--paper) / <alpha-value>)",
        cloud: "hsl(var(--cloud) / <alpha-value>)",
        ink: {
          DEFAULT: "hsl(var(--ink) / <alpha-value>)",
          soft: "hsl(var(--ink-soft) / <alpha-value>)",
        },
      },
      fontSize: {
        // Consolidated from ~23 ad hoc text-[Npx] values scattered across
        // dashboard pages into one named scale. Deliberately not named
        // xs/sm/base/... — those keys are Tailwind's default rem-based
        // scale and are already used elsewhere in this app; reusing them
        // here would silently change those too. No bundled line-height,
        // so each usage's existing leading-* class keeps behaving as before.
        5: "5px",
        8: "8px",
        10: "10px",
        11: "11px",
        12: "12px",
        13: "13px",
        14: "14px",
        15: "15px",
        16: "16px",
        17: "17px",
        18: "18px",
        32: "32px",
        38: "38px",
        64: "64px",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: [
          "Space Grotesk",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "JetBrains Mono",
          "Cascadia Mono",
          "monospace",
        ],
      },
      boxShadow: {
        sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
      },
    },
  },
  plugins: [
    // short: a desktop window too short for the roomy sign-in form, e.g. most laptops.
    // Stack it as lg:short: where it has to beat an lg: class.
    ({ addVariant }) => addVariant("short", "@media (min-width: 1024px) and (max-height: 900px)"),
    require("tailwindcss-animate"),
  ],
};
