/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        confectionery: {
          pink: "#D94F8A",
          blush: "#FCE4EF",
          gold: "#C99A2E",
          graphite: "#2B2528",
          muted: "#6F5F66",
          success: "#2E7D5B",
          info: "#2F6FA3",
        },
      },
    },
  },
  plugins: [],
};
