/**
 * Aegis-20K Weapon Database & Threat Generator.
 * Contains simulated threat profiles, weapon specs, and random target generation.
 */

export interface WeaponSpec {
  id: string;
  name: string;
  type: "missile" | "artillery" | "drone" | "aircraft" | "naval" | "ground";
  origin: string;
  range: number; // km
  speed: number; // mach
  warhead: string;
  guidance: string;
  threatLevel: 1 | 2 | 3 | 4 | 5;
  description: string;
}

export interface ThreatTarget {
  id: string;
  bearing: number; // degrees 0-360
  range: number; // km (0-20)
  speed: number; // knots
  altitude: number; // m
  heading: number; // degrees
  type: WeaponSpec;
  detectedAt: number;
  isNeutralized: boolean;
  isIntercepted: boolean;
  signalStrength: number; // 0-1
}

export interface RadarContact {
  x: number; // normalized 0-1
  y: number;
  range: number;
  bearing: number;
  threat: boolean;
  label: string;
  speed: number;
  altitude: number;
}

let targetCounter = 0;

export const WEAPON_DB: WeaponSpec[] = [
  {
    id: "w-001",
    name: "AGM-158C LRASM",
    type: "missile",
    origin: "USA",
    range: 370,
    speed: 0.85,
    warhead: "450kg HE",
    guidance: "IIR + INS/GPS",
    threatLevel: 5,
    description: "Anti-ship cruise missile with stealth profiling and autonomous targeting.",
  },
  {
    id: "w-002",
    name: "Zircon 3M22",
    type: "missile",
    origin: "Russia",
    range: 1000,
    speed: 8,
    warhead: "300kg HE",
    guidance: "Scramjet + GLONASS",
    threatLevel: 5,
    description: "Hypersonic anti-ship missile capable of Mach 8 evasive maneuvers.",
  },
  {
    id: "w-003",
    name: "DF-21D",
    type: "missile",
    origin: "China",
    range: 1500,
    speed: 10,
    warhead: "600kg HE/NE",
    guidance: "Beidou + IIR",
    threatLevel: 5,
    description: "Anti-ship ballistic missile with carrier-kill capability.",
  },
  {
    id: "w-004",
    name: "Kh-101",
    type: "missile",
    origin: "Russia",
    range: 3000,
    speed: 0.75,
    warhead: "400kg HE",
    guidance: "INS + GLONASS + TERCOM",
    threatLevel: 4,
    description: "Air-launched cruise missile with terrain-following radar.",
  },
  {
    id: "w-005",
    name: "Type 055 Destroyer",
    type: "naval",
    origin: "China",
    range: 500,
    speed: 30,
    warhead: "112 VLS cells",
    guidance: "AESA + HQ-9",
    threatLevel: 4,
    description: "Guided-missile destroyer with advanced AESA radar suite.",
  },
  {
    id: "w-006",
    name: "Shahed 136",
    type: "drone",
    origin: "Iran",
    range: 2000,
    speed: 0.2,
    warhead: "50kg HE",
    guidance: "INS + GPS",
    threatLevel: 3,
    description: "Loitering munition with swarm capability and acoustic signature.",
  },
  {
    id: "w-007",
    name: "Su-57 Felon",
    type: "aircraft",
    origin: "Russia",
    range: 1500,
    speed: 2,
    warhead: "30mm + AAMs",
    guidance: "AESA + IRST",
    threatLevel: 4,
    description: "5th-gen stealth fighter with supercruise and electronic warfare suite.",
  },
  {
    id: "w-008",
    name: "M142 HIMARS",
    type: "artillery",
    origin: "USA",
    range: 300,
    speed: 0,
    warhead: "M57 ATACMS",
    guidance: "INS + GPS",
    threatLevel: 3,
    description: "Mobile rocket artillery system with precision strike capability.",
  },
  {
    id: "w-009",
    name: "BGM-109 Tomahawk",
    type: "missile",
    origin: "USA",
    range: 1600,
    speed: 0.74,
    warhead: "450kg HE",
    guidance: "INS + GPS + TERCOM",
    threatLevel: 4,
    description: "Subsonic cruise missile with terrain contour matching guidance.",
  },
  {
    id: "w-010",
    name: "Kinzhal Kh-47M2",
    type: "missile",
    origin: "Russia",
    range: 2000,
    speed: 12,
    warhead: "500kg HE/NE",
    guidance: "INS + GLONASS",
    threatLevel: 5,
    description: "Aeroballistic hypersonic missile launched from MiG-31K.",
  },
  {
    id: "w-011",
    name: "S-400 SAM",
    type: "ground",
    origin: "Russia",
    range: 400,
    speed: 0,
    warhead: "40N6 missile",
    guidance: "AESA + radar",
    threatLevel: 4,
    description: "Long-range surface-to-air missile system with 400km engagement range.",
  },
  {
    id: "w-012",
    name: "B-2 Spirit",
    type: "aircraft",
    origin: "USA",
    range: 11000,
    speed: 0.95,
    warhead: "JDAMs + B61s",
    guidance: "INS + GPS + TA",
    threatLevel: 4,
    description: "Stealth strategic bomber with low-observable flying wing design.",
  },
];

export function generateRandomTarget(): ThreatTarget {
  const bearing = Math.random() * 360;
  const range = 2 + Math.random() * 18;
  const weapon = WEAPON_DB[Math.floor(Math.random() * WEAPON_DB.length)];
  targetCounter++;
  return {
    id: `TGT-${String(targetCounter).padStart(4, "0")}`,
    bearing,
    range,
    speed: 15 + Math.random() * 60,
    altitude: Math.random() * 12000,
    heading: Math.random() * 360,
    type: weapon,
    detectedAt: Date.now(),
    isNeutralized: false,
    isIntercepted: false,
    signalStrength: 0.3 + Math.random() * 0.7,
  };
}

export function generateRandomContact(): RadarContact {
  const bearing = Math.random() * 360;
  const range = 1 + Math.random() * 19;
  const rad = (bearing * Math.PI) / 180;
  const x = 0.5 + (range / 20) * 0.5 * Math.sin(rad);
  const y = 0.5 - (range / 20) * 0.5 * Math.cos(rad);
  const threat = Math.random() > 0.6;
  return {
    x,
    y,
    range: Math.round(range * 10) / 10,
    bearing: Math.round(bearing),
    threat,
    label: threat ? "HOSTILE" : "FRIEND",
    speed: Math.round(10 + Math.random() * 50),
    altitude: Math.round(Math.random() * 12000),
  };
}

export function getRandomThreatData(): { acoustic: number[]; thermal: number[]; rf: number[] } {
  const len = 50;
  return {
    acoustic: Array.from({ length: len }, () => Math.random()),
    thermal: Array.from({ length: len }, () => Math.random()),
    rf: Array.from({ length: len }, () => Math.random()),
  };
}

export function formatBearing(deg: number): string {
  return `${Math.round(deg)}°`;
}

export function formatRange(km: number): string {
  return `${km.toFixed(1)} km`;
}

export function formatSpeed(knots: number): string {
  return `${Math.round(knots)} kts`;
}

export function formatAltitude(m: number): string {
  return `${Math.round(m)} m`;
}