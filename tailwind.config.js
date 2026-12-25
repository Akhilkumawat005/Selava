/** @type {import('tailwindcss').Config} */
const mix = (variable) =>
  `color-mix(in srgb, var(${variable}) calc(<alpha-value> * 100%), transparent)`;

module.exports = {
  darkMode: ["class"],
  future: { hoverOnlyWhenSupported: true },
  content: ["./src/**/*.{ts,tsx,js,jsx}"],
  prefix: "",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        display: ["'Archivo Variable'", "'Archivo'", "Arial Narrow", "sans-serif"],
      },
      colors: {
        bg: mix("--bg"),
        fg: mix("--fg"),
        panel: "var(--panel)",
        field: "var(--field)",
        hover: "var(--hover)",
        photo: "var(--photo)",
        glass: "var(--glass)",
        scrim: "var(--scrim)",
        line: "var(--line)",
        "line-soft": "var(--line-soft)",
        card: "var(--card)",
        ring: "var(--ring)",
        skel: "var(--skel)",
        muted: "var(--muted)",
        err: {
          bg: "var(--err-bg)",
          fg: "var(--err-fg)",
          line: "var(--err-line)",
        },
      },
      borderRadius: {
        pill: "999px",
        field: "16px",
        chip: "20px",
        toast: "22px",
        photo: "24px",
        "photo-lg": "28px",
        section: "32px",
      },
      fontSize: {
        13: ["13px", "1.45"],
      },
      transitionTimingFunction: {
        out: "var(--ease-out)",
        "in-out": "var(--ease-in-out)",
        drawer: "var(--ease-drawer)",
      },
      transitionDuration: {
        120: "120ms",
        220: "220ms",
        350: "350ms",
        420: "420ms",
        450: "450ms",
      },
      boxShadow: {
        float: "var(--shadow-float)",
        lift: "var(--shadow-lift)",
        hero: "var(--shadow-hero)",
      },
      keyframes: {
        shimmer: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        pop: {
          "0%": { transform: "scale(1)", animationTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" },
          "30%": { transform: "scale(1.32)", animationTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" },
          "55%": { transform: "scale(0.9)", animationTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" },
          "75%": { transform: "scale(1.06)", animationTimingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" },
          "100%": { transform: "scale(1)" },
        },
        spark: {
          "0%": { transform: "translate(var(--x0), var(--y0)) scale(1)", opacity: "0" },
          "8%": { opacity: "1" },
          "55%": { opacity: "1" },
          "100%": { transform: "translate(var(--dx), var(--dy)) scale(0.3)", opacity: "0" },
        },
        swap: {
          from: { opacity: "0", transform: "scale(0.985)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        roll: {
          from: { opacity: "0", transform: "translateY(var(--roll, 8px))" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        rise: {
          from: { transform: "translateY(105%)" },
          to: { transform: "translateY(0)" },
        },
        "confetti-fall": {
          "0%": { transform: "translate3d(0, -12vh, 0) rotate(0deg)", opacity: "1" },
          "85%": { opacity: "1" },
          "100%": { transform: "translate3d(var(--drift, 0px), 100vh, 0) rotate(var(--spin, 540deg))", opacity: "0" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s ease-in-out infinite",
        pop: "pop 560ms both",
        spark: "spark 560ms cubic-bezier(0.23, 1, 0.32, 1) forwards",
        swap: "swap 260ms var(--ease-out) both",
        "fade-in": "fade-in 220ms var(--ease-out) both",
        roll: "roll 220ms var(--ease-out) both",
        rise: "rise 620ms var(--ease-out) both",
      },
    },
  },
  plugins: [],
};
