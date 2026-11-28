import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef7f2",
          100: "#d6ebde",
          200: "#aed7be",
          300: "#7fbd98",
          400: "#559f76",
          500: "#3a835c",
          600: "#2d6849",
          700: "#25533c",
          800: "#1e4231",
          900: "#193629",
        },
      },
    },
  },
  plugins: [],
};
export default config;
