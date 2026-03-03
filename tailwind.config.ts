import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Open Sans"', '"Segoe UI"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        /* Bamboo Neutral */
        border: "#e2e8e2",
        background: "#f5f7f5",
        foreground: "#1a2e1a",
        card: { DEFAULT: "#ffffff", foreground: "#1a2e1a" },
        muted: { DEFAULT: "#f0f5f0", foreground: "#5a6b5a" },
        accent: { DEFAULT: "#eef7dc", foreground: "#1a2e1a" },
        /* Bamboo Brand Green */
        primary: { DEFAULT: "#76bc21", foreground: "#ffffff", hover: "#5e9819", pressed: "#3d6410", subtle: "#eef7dc" },
        /* Bamboo Status */
        destructive: { DEFAULT: "#c0392b", foreground: "#ffffff" },
        success: { DEFAULT: "#27ae60", foreground: "#ffffff" },
        warning: { DEFAULT: "#f39c12", foreground: "#ffffff" },
        info: { DEFAULT: "#2980b9", foreground: "#ffffff" },
        /* Bamboo Supplementary */
        "bamboo-teal": "#1abc9c",
        "bamboo-navy": "#1a2e4a",
        "bamboo-slate": "#5a6b7a",
        "bamboo-lime": "#a8d84a",
      },
      borderRadius: { lg: "6px", md: "4px", sm: "3px", xl: "10px" },
      boxShadow: {
        "fluent-2": "0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)",
        "fluent-4": "0 2px 6px rgba(0,0,0,0.10), 0 1px 3px rgba(0,0,0,0.08)",
        "fluent-8": "0 4px 12px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.08)",
        "fluent-16": "0 8px 20px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.08)",
        "fluent-28": "0 14px 32px rgba(0,0,0,0.14), 0 4px 8px rgba(0,0,0,0.08)",
      },
    },
  },
  plugins: [],
};
export default config;
