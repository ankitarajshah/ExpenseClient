/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class", '.dark-theme'],
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  // Preflight is safe to enable now that no react-bootstrap components remain
  // anywhere in src/ (confirmed via grep) — only plain Bootstrap utility
  // classes (.row/.col-*/.d-flex/etc, from the still-imported bootstrap.min.css)
  // are left, and those aren't touched by Preflight's element-default resets.
  // Without this, native browser button chrome (a visible border/box) showed
  // through on shadcn's borderless "ghost" buttons.
  //
  // NOTE: Bootstrap 5 ships utility classes with the SAME NAMES as several of
  // ours (bg-primary, text-primary, text-danger, bg-danger, text-success,
  // text-info, text-warning, text-muted, border-primary, border-danger,
  // rounded-pill, shadow-sm, shadow-lg) using `!important`, which silently wins over our
  // non-important versions with the WRONG value (e.g. Bootstrap's default
  // blue instead of our theme color). A blanket `important: true` here was
  // tried and reverted — it "fixed" those but also made every plain Bootstrap
  // spacing/layout class (mt-4, p-3, gap-4, etc, still used in several
  // not-yet-restyled places) resolve to OUR --space-* scale instead of
  // Bootstrap's, silently shrinking their spacing (e.g. --space-4 is 16px vs
  // Bootstrap's mt-4 at 24px). The targeted fix instead is a small manual
  // !important override block in src/styles/tailwind.css, scoped to only the
  // specific classes with a genuine value collision — see that file.
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "var(--color-primary)",
          hover: "var(--color-primary-hover)",
          light: "var(--color-primary-light)",
        },
        accent: "var(--color-accent)",
        surface: {
          DEFAULT: "var(--color-surface)",
          alt: "var(--color-surface-alt)",
          hover: "var(--color-surface-hover)",
        },
        border: {
          DEFAULT: "var(--color-border)",
          strong: "var(--color-border-strong)",
        },
        background: "var(--color-bg)",
        foreground: "var(--color-text)",
        muted: "var(--color-text-muted)",
        "on-primary": "var(--color-text-on-primary)",
        success: { DEFAULT: "var(--color-success)", bg: "var(--color-success-bg)" },
        warning: { DEFAULT: "var(--color-warning)", bg: "var(--color-warning-bg)" },
        danger: { DEFAULT: "var(--color-danger)", bg: "var(--color-danger-bg)" },
        info: { DEFAULT: "var(--color-info)", bg: "var(--color-info-bg)" },
      },
      spacing: {
        1: "var(--space-1)",
        2: "var(--space-2)",
        3: "var(--space-3)",
        4: "var(--space-4)",
        5: "var(--space-5)",
        6: "var(--space-6)",
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        pill: "var(--radius-pill)",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
      },
      fontSize: {
        xs: "var(--font-size-xs)",
        sm: "var(--font-size-sm)",
        base: "var(--font-size-base)",
        lg: "var(--font-size-lg)",
        xl: "var(--font-size-xl)",
      },
      fontFamily: {
        sans: [
          "Poppins",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      transitionDuration: {
        base: "200ms",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
