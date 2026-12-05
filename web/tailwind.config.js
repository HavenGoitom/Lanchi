/** @type {import('tailwindcss').Config} */
export default {
  content: ["./web/index.html", "./web/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        violet: "#7B5CD6",
        plum: "#3B2063",
        lavender: "#F1ECFC",
        sky: "#8EC5F4",
        danger: "#D92D20",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 18px 60px rgba(58, 34, 96, .08)",
      },
    },
  },
  plugins: [],
};
