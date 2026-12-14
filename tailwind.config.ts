import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1d261f",
        paper: "#f7f5ef",
        tomato: "#e65332",
        olive: "#667b49",
        gold: "#f0b64b",
      },
      boxShadow: {
        soft: "0 16px 50px rgba(34, 41, 31, .09)",
      },
      fontFamily: {
        sans: ["Arial", "Helvetica", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
