export interface ColorPreset {
  name: string;
  fgColor: string;
  bgColor: string;
  description: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  {
    name: "Classic Ink",
    fgColor: "#000000",
    bgColor: "#FFFFFF",
    description: "High-contrast traditional black and white"
  },
  {
    name: "Midnight Slate",
    fgColor: "#1E293B",
    bgColor: "#F8FAFC",
    description: "Deep slate gray on sleek paper-white"
  },
  {
    name: "Royal Cobalt",
    fgColor: "#1D4ED8",
    bgColor: "#EFF6FF",
    description: "Modern electric blue on soft azure"
  },
  {
    name: "Forest Pine",
    fgColor: "#065F46",
    bgColor: "#F0FDF4",
    description: "Rich emerald green on natural tint"
  },
  {
    name: "Burgundy Velvet",
    fgColor: "#991B1B",
    bgColor: "#FEF2F2",
    description: "Deep berry red on warm linen"
  },
  {
    name: "Dark Techno",
    fgColor: "#10B981",
    bgColor: "#0F172A",
    description: "Cyberpunk neon green on midnight black"
  }
];

export const TEMPLATE_LINKS = [
  { label: "AI Studio Build", url: "https://ai.studio/build" },
  { label: "Google Search", url: "https://www.google.com" },
  { label: "GitHub", url: "https://github.com" },
  { label: "YouTube Video", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
];
