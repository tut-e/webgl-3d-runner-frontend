export interface DroneSkin {
  id: string;
  name: string;
  bodyColor: string;
  accentColor: string;
  emissiveColor: string;
  metalness: number;
  roughness: number;
}

export const DRONE_SKINS: DroneSkin[] = [
  {
    id: "cyber_cyan",
    name: "Cyber Cyan",
    bodyColor: "#0f172a",
    accentColor: "#38bdf8",
    emissiveColor: "#0284c7",
    metalness: 0.75,
    roughness: 0.25,
  },
  {
    id: "solar_gold",
    name: "Solar Edition",
    bodyColor: "#1c1917",
    accentColor: "#fbbf24",
    emissiveColor: "#d97706",
    metalness: 0.85,
    roughness: 0.2,
  },
  {
    id: "emerald_pro",
    name: "Eco Emerald",
    bodyColor: "#064e3b",
    accentColor: "#34d399",
    emissiveColor: "#059669",
    metalness: 0.6,
    roughness: 0.3,
  },
];
