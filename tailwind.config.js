/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#050A14",
        foreground: "#F5F2EB",
        brand: {
          dark: {
            950: "#050A14",
            900: "#081120",
            850: "#0C192E",
            800: "#11223D",
            700: "#1A3257",
            600: "#244475",
          },
          emerald: {
            950: "#061326",
            900: "#0A203D",
            850: "#0F2D54",
            800: "#153B6B",
            700: "#1D4E89",
            600: "#2563A6",
            500: "#3178C6",
            400: "#5B9BD5",
            300: "#93C2EC",
            100: "#E6F1FC",
          },
          amber: {
            900: "#4A3818",
            800: "#695023",
            700: "#8C6B30",
            600: "#AD8641",
            500: "#C8A25A",
            400: "#D6B472",
            300: "#E5CA94",
            200: "#F0DFB9",
            100: "#F9F2E3",
          },
          gold: {
            900: "#4A3818",
            800: "#695023",
            700: "#8C6B30",
            600: "#AD8641",
            500: "#C8A25A",
            400: "#D6B472",
            300: "#E5CA94",
            200: "#F0DFB9",
            100: "#F9F2E3",
          }
        },
      },
      fontFamily: {
        ibm: ["var(--font-ibm)", "Tajawal", "Cairo", "sans-serif"],
        cairo: ["var(--font-alexandria)", "Cairo", "sans-serif"],
        alexandria: ["var(--font-alexandria)", "Cairo", "sans-serif"],
        amiri: ["var(--font-amiri)", "Amiri", "serif"],
      },
      backgroundImage: {
        "luxury-radial": "radial-gradient(ellipse at 50% 0%, rgba(49, 120, 198, 0.16), transparent 62%), radial-gradient(ellipse at 85% 20%, rgba(200, 162, 90, 0.08), transparent 50%)",
        "card-glass": "linear-gradient(180deg, rgba(12, 25, 46, 0.96) 0%, rgba(8, 17, 32, 0.98) 100%)",
        "gold-gradient": "linear-gradient(135deg, #E5CA94 0%, #C8A25A 55%, #AD8641 100%)",
        "emerald-gradient": "linear-gradient(135deg, #5B9BD5 0%, #3178C6 55%, #1D4E89 100%)",
      },
      boxShadow: {
        "gold-glow": "0 12px 32px -12px rgba(200, 162, 90, 0.25)",
        "emerald-glow": "0 12px 32px -12px rgba(49, 120, 198, 0.24)",
        "card-luxury": "0 20px 50px -15px rgba(0, 0, 0, 0.78)",
      },
      lineHeight: {
        "arabic-normal": "1.65",
        "arabic-relaxed": "1.85",
        "arabic-loose": "2.05",
      },
    },
  },
  plugins: [],
};
