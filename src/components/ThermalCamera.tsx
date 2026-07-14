import { useState, useEffect, useRef, useCallback } from "react";
import {
  DeviceMobileCamera,
  Thermometer,
  Plus,
  Minus,
  Target,
} from "@phosphor-icons/react";
import { playLockOn } from "../utils/audio";

type ThermalPalette = "white-hot" | "black-hot" | "ironbow" | "rainbow";

interface ReticleTarget {
  id: string;
  x: number; // normalized 0-1
  y: number;
  label: string;
  temp: number; // °C
  range: number; // m
  locked: boolean;
}

const PALETTES: ThermalPalette[] = ["white-hot", "black-hot", "ironbow", "rainbow"];

function getThermalColor(val: number, palette: ThermalPalette): string {
  // val 0-1
  switch (palette) {
    case "white-hot":
      return `rgb(${Math.round(val * 255)}, ${Math.round(val * 255)}, ${Math.round(val * 255)})`;
    case "black-hot":
      return `rgb(${Math.round((1 - val) * 255)}, ${Math.round((1 - val) * 255)}, ${Math.round((1 - val) * 255)})`;
    case "ironbow":
      if (val < 0.33) {
        const t = val / 0.33;
        return `rgb(${Math.round(t * 50)}, 0, ${Math.round(50 + t * 205)})`;
      } else if (val < 0.66) {
        const t = (val - 0.33) / 0.33;
        return `rgb(${Math.round(50 + t * 205)}, 0, ${Math.round(255 - t * 205)})`;
      } else {
        const t = (val - 0.66) / 0.34;
        return `rgb(255, ${Math.round(t * 200)}, 0)`;
      }
    case "rainbow":
      const hue = (1 - val) * 270;
      return `hsl(${hue}, 100%, 50%)`;
    default:
      return `rgb(${Math.round(val * 255)}, ${Math.round(val * 255)}, ${Math.round(val * 255)})`;
  }
}

function generateThermalPixelData(): number[][] {
  return Array.from({ length: 60 }, () =>
    Array.from({ length: 80 }, () => Math.random())
  );
}

export default function ThermalCamera() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [palette, setPalette] = useState<ThermalPalette>("white-hot");
  const [zoom, setZoom] = useState(1);
  const [targets, setTargets] = useState<ReticleTarget[]>([]);
  const [selectedTarget, setSelectedTarget] = useState<ReticleTarget | null>(null);
  const [crosshairPos, setCrosshairPos] = useState({ x: 0.5, y: 0.5 });
  const pixelDataRef = useRef(generateThermalPixelData());
  const animRef = useRef<number>(0);

  // Initialize targets
  useEffect(() => {
    setTargets([
      {
        id: "TGT-001",
        x: 0.3,
        y: 0.35,
        label: "HOSTILE APC",
        temp: 42.6,
        range: 2800,
        locked: false,
      },
      {
        id: "TGT-002",
        x: 0.7,
        y: 0.6,
        label: "INFANTRY SQUAD",
        temp: 36.8,
        range: 1200,
        locked: false,
      },
      {
        id: "TGT-003",
        x: 0.55,
        y: 0.25,
        label: "SAM LAUNCHER",
        temp: 58.3,
        range: 4500,
        locked: false,
      },
    ]);
  }, []);

  // Draw thermal image
  const drawThermal = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    // Draw thermal noise with slight animation
    const data = pixelDataRef.current;
    data.forEach((row, y) => {
      row.forEach((val, x) => {
        // Add slight noise drift
        const drift = Math.sin(Date.now() / 1000 + x * 0.1 + y * 0.1) * 0.05;
        const v = Math.max(0, Math.min(1, val + drift));
        ctx.fillStyle = getThermalColor(v, palette);
        ctx.fillRect(x * (w / 80), y * (h / 60), w / 80 + 1, h / 60 + 1);
      });
    });

    // Draw hotter areas (simulated hotspots)
    const hotspots = [
      { x: 0.3, y: 0.35, intensity: 0.8 },
      { x: 0.7, y: 0.6, intensity: 0.65 },
      { x: 0.55, y: 0.25, intensity: 0.9 },
    ];
    hotspots.forEach(({ x, y, intensity }) => {
      const px = x * w;
      const py = y * h;
      const radius = 15 + intensity * 10;
      const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius);
      gradient.addColorStop(0, getThermalColor(intensity, palette));
      gradient.addColorStop(1, "transparent");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // Crosshair
    const cx = crosshairPos.x * w;
    const cy = crosshairPos.y * h;
    ctx.strokeStyle = "rgba(16, 185, 129, 0.8)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy);
    ctx.lineTo(cx - 8, cy);
    ctx.moveTo(cx + 8, cy);
    ctx.lineTo(cx + 20, cy);
    ctx.moveTo(cx, cy - 20);
    ctx.lineTo(cx, cy - 8);
    ctx.moveTo(cx, cy + 8);
    ctx.lineTo(cx, cy + 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(16, 185, 129, 0.3)";
    ctx.stroke();

    // Target boxes
    targets.forEach((t) => {
      const isSelected = selectedTarget?.id === t.id;
      const tx = t.x * w;
      const ty = t.y * h;
      const boxSize = 20;

      ctx.strokeStyle = isSelected
        ? "rgba(239, 68, 68, 0.9)"
        : t.locked
        ? "rgba(239, 68, 68, 0.6)"
        : "rgba(16, 185, 129, 0.4)";
      ctx.lineWidth = isSelected ? 1.5 : 1;
      ctx.strokeRect(tx - boxSize, ty - boxSize / 2, boxSize * 2, boxSize);

      // Label
      ctx.fillStyle = isSelected
        ? "rgba(239, 68, 68, 0.9)"
        : "rgba(16, 185, 129, 0.6)";
      ctx.font = "7px monospace";
      ctx.textAlign = "left";
      ctx.fillText(t.label, tx + boxSize + 3, ty + 2);
    });
  }, [palette, crosshairPos, targets, selectedTarget]);

  useEffect(() => {
    const loop = () => {
      drawThermal();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [drawThermal]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setCrosshairPos({ x, y });

    // Check if clicking on a target
    let found: ReticleTarget | null = null;
    targets.forEach((t) => {
      const dist = Math.sqrt((x - t.x) ** 2 + (y - t.y) ** 2);
      if (dist < 0.05) found = t;
    });
    setSelectedTarget(found === selectedTarget ? null : found);
    if (found) {
      playLockOn();
      setTargets((prev) =>
        prev.map((t) => (t.id === found.id ? { ...t, locked: !t.locked } : t))
      );
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setCrosshairPos({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  };

  return (
    <div className="relative h-full w-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1 bg-black/60 border-b border-emerald-900/30">
        <div className="flex items-center gap-2">
          <DeviceMobileCamera size={14} weight="fill" className="text-emerald-400" />
          <span className="text-[10px] tracking-widest font-bold text-emerald-400">
            THERMAL / FLIR-STAR
          </span>
          <span className="text-[8px] text-emerald-600">{zoom}x</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[8px] text-emerald-600">
            {selectedTarget
              ? `TEMP: ${selectedTarget.temp}°C`
              : `${(crosshairPos.x * 100).toFixed(0)}% ${(crosshairPos.y * 100).toFixed(0)}%`}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 px-3 py-1 bg-black/40 border-b border-emerald-900/20">
        <div className="flex gap-1">
          {PALETTES.map((p) => (
            <button
              key={p}
              onClick={() => setPalette(p)}
              className={`px-2 py-0.5 rounded text-[7px] tracking-widest transition-colors uppercase ${
                palette === p
                  ? "bg-emerald-950/50 text-emerald-400 border border-emerald-700/50"
                  : "text-emerald-700 hover:text-emerald-500 border border-transparent"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 ml-auto">
          <button
            onClick={() => setZoom((z) => Math.max(1, z - 1))}
            className="p-0.5 rounded text-emerald-600 hover:text-emerald-400"
          >
            <Minus size={12} />
          </button>
          <span className="text-[9px] text-emerald-500 w-6 text-center">{zoom}x</span>
          <button
            onClick={() => setZoom((z) => Math.min(8, z + 1))}
            className="p-0.5 rounded text-emerald-600 hover:text-emerald-400"
          >
            <Plus size={12} />
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-crosshair"
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMove}
        />
      </div>

      {/* Target info bar */}
      {selectedTarget && (
        <div className="bg-black/90 border-t border-emerald-900/50 px-3 py-1.5">
          <div className="flex items-center gap-3 text-[9px]">
            <Target size={12} weight={selectedTarget.locked ? "fill" : "regular"} className={selectedTarget.locked ? "text-red-400" : "text-emerald-400"} />
            <span className={selectedTarget.locked ? "text-red-400" : "text-emerald-400"}>
              {selectedTarget.label}
            </span>
            <span className="text-emerald-600">|</span>
            <span className="text-emerald-500">TEMP: {selectedTarget.temp}°C</span>
            <span className="text-emerald-600">|</span>
            <span className="text-emerald-500">RNG: {selectedTarget.range}m</span>
            <span className="text-emerald-600">|</span>
            <span className={selectedTarget.locked ? "text-red-400 animate-blink-alert" : "text-emerald-500"}>
              {selectedTarget.locked ? "LOCKED" : "TRACKING"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}