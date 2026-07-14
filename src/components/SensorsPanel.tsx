import { useState, useEffect, useRef } from "react";
import {
  Waveform,
  WifiHigh,
  Radioactive,
  Thermometer,
  Microphone,
  Eye,
} from "@phosphor-icons/react";
import { getRandomThreatData } from "../utils/mockData";
import { playIntercept } from "../utils/audio";

type SensorMode = "acoustic" | "thermal" | "rf";

interface SensorChannel {
  id: string;
  name: string;
  frequency: string;
  band: string;
  active: boolean;
  signal: number; // 0-100
}

const CHANNELS: SensorChannel[] = [
  { id: "ch-1", name: "CH-1 VLF", frequency: "3 kHz", band: "VLF", active: true, signal: 78 },
  { id: "ch-2", name: "CH-2 LF", frequency: "30 kHz", band: "LF", active: true, signal: 65 },
  { id: "ch-3", name: "CH-3 MF", frequency: "300 kHz", band: "MF", active: true, signal: 45 },
  { id: "ch-4", name: "CH-4 HF", frequency: "3 MHz", band: "HF", active: false, signal: 22 },
  { id: "ch-5", name: "CH-5 VHF", frequency: "30 MHz", band: "VHF", active: true, signal: 88 },
  { id: "ch-6", name: "CH-6 UHF", frequency: "300 MHz", band: "UHF", active: true, signal: 55 },
  { id: "ch-7", name: "CH-7 SHF", frequency: "3 GHz", band: "SHF", active: false, signal: 15 },
  { id: "ch-8", name: "CH-8 EHF", frequency: "30 GHz", band: "EHF", active: true, signal: 72 },
];

function WaveformVisualizer({ mode }: { mode: SensorMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dataRef = useRef<number[]>([]);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const { acoustic, thermal, rf } = getRandomThreatData();
    dataRef.current = mode === "acoustic" ? acoustic : mode === "thermal" ? thermal : rf;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      // Shift data
      if (Math.random() > 0.3) {
        dataRef.current.shift();
        dataRef.current.push(Math.random());
      }

      const color =
        mode === "acoustic"
          ? "rgba(16, 185, 129, 0.6)"
          : mode === "thermal"
          ? "rgba(239, 68, 68, 0.6)"
          : "rgba(59, 130, 246, 0.6)";

      const data = dataRef.current;
      const step = w / data.length;

      ctx.beginPath();
      ctx.moveTo(0, h);
      data.forEach((val, i) => {
        ctx.lineTo(i * step, h - val * h);
      });
      ctx.lineTo(w, h);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "transparent");
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      data.forEach((val, i) => {
        if (i === 0) ctx.moveTo(i * step, h - val * h);
        else ctx.lineTo(i * step, h - val * h);
      });
      ctx.stroke();

      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full rounded"
    />
  );
}

function SpectrumAnalyzer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barsRef = useRef<number[]>(Array.from({ length: 32 }, () => Math.random()));
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      // Update bars
      barsRef.current = barsRef.current.map((b) => {
        const delta = (Math.random() - 0.5) * 0.15;
        return Math.max(0.05, Math.min(1, b + delta));
      });

      const barW = w / barsRef.current.length;
      barsRef.current.forEach((val, i) => {
        const barH = val * h;
        const hue = 120 - val * 120; // green to red
        ctx.fillStyle = `hsla(${hue}, 80%, 50%, 0.6)`;
        ctx.fillRect(i * barW + 1, h - barH, barW - 2, barH);
      });

      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full rounded"
    />
  );
}

export default function SensorsPanel() {
  const [mode, setMode] = useState<SensorMode>("acoustic");
  const [channels, setChannels] = useState(CHANNELS);
  const [interceptSig, setInterceptSig] = useState(false);

  // Random intercept events
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setInterceptSig(true);
        playIntercept();
        setTimeout(() => setInterceptSig(false), 2000);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Update channel signals
  useEffect(() => {
    const interval = setInterval(() => {
      setChannels((prev) =>
        prev.map((ch) => ({
          ...ch,
          signal: Math.max(5, Math.min(100, ch.signal + (Math.random() - 0.5) * 20)),
        }))
      );
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const MODE_ICONS: Record<SensorMode, typeof Waveform> = {
    acoustic: Microphone,
    thermal: Thermometer,
    rf: WifiHigh,
  };
  const ModeIcon = MODE_ICONS[mode];

  return (
    <div className="relative h-full w-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1 bg-black/60 border-b border-emerald-900/30">
        <div className="flex items-center gap-2">
          <Waveform size={14} weight="fill" className="text-emerald-400" />
          <span className="text-[10px] tracking-widest font-bold text-emerald-400">
            SENSOR SUITE / ES-5200
          </span>
          <span className="text-[8px] text-emerald-600">EW:ACTIVE</span>
        </div>
        {interceptSig && (
          <div className="flex items-center gap-1 text-red-400 animate-blink-alert">
            <Radioactive size={10} weight="fill" />
            <span className="text-[8px] tracking-widest">SIGINT INTERCEPT</span>
          </div>
        )}
      </div>

      {/* Mode selector */}
      <div className="flex gap-1 px-3 py-1.5 bg-black/40 border-b border-emerald-900/20">
        {(["acoustic", "thermal", "rf"] as SensorMode[]).map((m) => {
          const Icon = MODE_ICONS[m];
          const labels: Record<SensorMode, string> = {
            acoustic: "ACOUSTIC",
            thermal: "THERMAL",
            rf: "RF/EM",
          };
          return (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[8px] tracking-widest transition-colors ${
                mode === m
                  ? "bg-emerald-950/50 text-emerald-400 border border-emerald-700/50"
                  : "text-emerald-700 hover:text-emerald-500 border border-transparent"
              }`}
            >
              <Icon size={10} />
              {labels[m]}
            </button>
          );
        })}
      </div>

      {/* Main content - split layout */}
      <div className="flex-1 grid grid-rows-2 gap-1 p-2">
        {/* Waveform visualizer */}
        <div className="relative bg-black/60 rounded border border-emerald-900/30 p-1">
          <div className="absolute top-1 left-2 text-[7px] text-emerald-600 tracking-widest z-10">
            {mode.toUpperCase()} WAVEFORM
          </div>
          <WaveformVisualizer mode={mode} />
        </div>

        {/* Spectrum & channels */}
        <div className="grid grid-cols-2 gap-1">
          <div className="bg-black/60 rounded border border-emerald-900/30 p-1">
            <div className="text-[7px] text-emerald-600 tracking-widest mb-0.5">SPECTRUM</div>
            <SpectrumAnalyzer />
          </div>
          <div className="bg-black/60 rounded border border-emerald-900/30 p-1 overflow-y-auto">
            <div className="text-[7px] text-emerald-600 tracking-widest mb-0.5">FREQUENCY BANDS</div>
            <div className="space-y-0.5">
              {channels.map((ch) => (
                <div
                  key={ch.id}
                  className={`flex items-center justify-between px-1 py-0.5 rounded text-[7px] ${
                    ch.active ? "text-emerald-500" : "text-emerald-800"
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <Eye size={8} weight={ch.active ? "fill" : "regular"} />
                    <span>{ch.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-600">{ch.frequency}</span>
                    <div className="w-10 h-1.5 bg-black/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ch.signal > 70
                            ? "bg-emerald-500"
                            : ch.signal > 40
                            ? "bg-emerald-600"
                            : "bg-emerald-800"
                        }`}
                        style={{ width: `${ch.signal}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}