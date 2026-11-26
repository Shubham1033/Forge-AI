/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#090d16",
        foreground: "#f8fafc",
        card: "#0f172a",
        cardForeground: "#f8fafc",
        border: "#1e293b",
        primary: {
          DEFAULT: "#38bdf8",
          foreground: "#030712",
        },
        muted: "#94a3b8",
        accent: "#3b82f6",
      },
    },
  },
  plugins: [],
};
