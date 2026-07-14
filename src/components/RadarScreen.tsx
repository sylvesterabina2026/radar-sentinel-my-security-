import { useRef, useEffect, useState, useCallback } from "react";
import { Crosshair, Target, WarningCircle } from "@phosphor-icons/react";
import { generateRandomContact, formatBearing, formatRange, formatSpeed, formatAltitude, type RadarContact } from "../utils/mockData";
import { playSonarPing, playLockOn, playThreatSpotted } from "../utils/audio";

interface Props {
  active: boolean;
}

interface Ring {
  km: number;
  opacity: number;
}

const RINGS: Ring[] = [
  { km: 5, opacity: 0.25 },
  { km: 10, opacity: 0.15 },
  { km: 15, opacity: 0.1 },
  { km: 20, opacity: 0.08 },
];

export default function RadarScreen({ active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [contacts, setContacts] = useState<RadarContact[]>([]);
  const [selected, setSelected] = useState<RadarContact | null>(null);
  const [threatAlert, setThreatAlert] = useState(false);
  const [scanAngle, setScanAngle] = useState(0);
  const animRef = useRef<number>(0);
  const pingRef = useRef<number>(0);
  const threatTimerRef = useRef<ReturnType<typeof setInterval>>();

  // Generate initial contacts
  useEffect(() => {
    const initial = Array.from({ length: 8 }, () => generateRandomContact());
    setContacts(initial);
  }, []);

  // Periodic contact updates
  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => {
      setContacts((prev) => {
        const updated = prev.map((c) => ({
          ...c,
          x: c.x + (Math.random() - 0.5) * 0.01,
          y: c.y + (Math.random() - 0.5) * 0.01,
          range: Math.max(0.5, c.range + (Math.random() - 0.5) * 0.5),
        }));
        if (Math.random() > 0.7 && updated.length < 15) {
          updated.push(generateRandomContact());
        }
        return updated;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [active]);

  // Scan sweep animation
  useEffect(() => {
    if (!active) return;
    let angle = 0;
    const animate = () => {
      angle = (angle + 0.8) % 360;
      setScanAngle(angle);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [active]);

  // Periodic sonar pings
  useEffect(() => {
    if (!active) return;
    pingRef.current = window.setInterval(() => {
      playSonarPing(600, 0.15);
    }, 3000);
    return () => clearInterval(pingRef.current);
  }, [active]);

  // Random threat lock-ons
  useEffect(() => {
    if (!active) return;
    threatTimerRef.current = setInterval(() => {
      if (Math.random() > 0.6) {
        setThreatAlert(true);
        playThreatSpotted();
        setTimeout(() => setThreatAlert(false), 3000);
      }
    }, 8000);
    return () => clearInterval(threatTimerRef.current);
  }, [active]);

  // Draw radar canvas
  const drawRadar = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const maxR = Math.min(cx, cy) * 0.85;

    ctx.clearRect(0, 0, rect.width, rect.height);

    // Background
    ctx.fillStyle = "rgba(0, 0, 0, 0.95)";
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Range rings
    RINGS.forEach((ring) => {
      const r = (ring.km / 20) * maxR;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(16, 185, 129, ${ring.opacity})`;
      ctx.lineWidth = 0.5;
      ctx.stroke();

      // Range label
      ctx.fillStyle = `rgba(16, 185, 129, 0.4)`;
      ctx.font = "8px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${ring.km}km`, cx + r - 2, cy + 3);
    });

    // Crosshairs
    ctx.strokeStyle = "rgba(16, 185, 129, 0.06)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - maxR, cy);
    ctx.lineTo(cx + maxR, cy);
    ctx.moveTo(cx, cy - maxR);
    ctx.lineTo(cx, cy + maxR);
    ctx.stroke();

    // Sweep line
    if (active) {
      const rad = ((scanAngle - 90) * Math.PI) / 180;
      const sweepLen = maxR;
      const sweepX = cx + Math.cos(rad) * sweepLen;
      const sweepY = cy + Math.sin(rad) * sweepLen;

      // Gradient sweep
      const gradient = ctx.createConicGradient(rad, cx, cy);
      gradient.addColorStop(0, "rgba(16, 185, 129, 0.15)");
      gradient.addColorStop(0.02, "rgba(16, 185, 129, 0.4)");
      gradient.addColorStop(0.05, "rgba(16, 185, 129, 0.05)");
      gradient.addColorStop(1, "transparent");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, maxR, rad - 0.4, rad);
      ctx.closePath();
      ctx.fill();

      // Sweep line
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sweepX, sweepY);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.6)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#10b981";
    ctx.fill();

    // Draw contacts
    contacts.forEach((c) => {
      const px = cx + (c.x - 0.5) * 2 * maxR;
      const py = cy + (c.y - 0.5) * 2 * maxR;
      const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);
      if (dist > maxR) return;

      const size = c.threat ? 5 : 3;
      const isSelected = selected === c;

      if (c.threat) {
        // Threat: red diamond
        ctx.beginPath();
        ctx.moveTo(px, py - size);
        ctx.lineTo(px + size, py);
        ctx.lineTo(px, py + size);
        ctx.lineTo(px - size, py);
        ctx.closePath();
        ctx.fillStyle = isSelected ? "rgba(239, 68, 68, 0.8)" : "rgba(239, 68, 68, 0.5)";
        ctx.fill();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.9)";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        // Friend: green circle
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? "rgba(16, 185, 129, 0.4)" : "rgba(16, 185, 129, 0.2)";
        ctx.fill();
        ctx.strokeStyle = "rgba(16, 185, 129, 0.6)";
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // Label
      ctx.fillStyle = c.threat
        ? "rgba(239, 68, 68, 0.7)"
        : "rgba(16, 185, 129, 0.5)";
      ctx.font = "7px monospace";
      ctx.textAlign = "left";
      ctx.fillText(c.label, px + size + 3, py + 2);
    });
  }, [contacts, active, scanAngle, selected]);

  useEffect(() => {
    drawRadar();
  }, [drawRadar]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const maxR = Math.min(cx, cy) * 0.85;

    let closest: RadarContact | null = null;
    let closestDist = 20;
    contacts.forEach((c) => {
      const px = cx + (c.x - 0.5) * 2 * maxR;
      const py = cy + (c.y - 0.5) * 2 * maxR;
      const d = Math.sqrt((x - px) ** 2 + (y - py) ** 2);
      if (d < closestDist) {
        closestDist = d;
        closest = c;
      }
    });
    if (closest) {
      setSelected(closest === selected ? null : closest);
      if (closest.threat) playLockOn();
    }
  };

  return (
    <div className="relative h-full w-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1 bg-black/60 border-b border-emerald-900/30">
        <div className="flex items-center gap-2">
          <Crosshair size={14} weight="fill" className="text-emerald-400" />
          <span className="text-[10px] tracking-widest font-bold text-emerald-400">
            RADAR / AN/SPY-6(V)
          </span>
          <span className="text-[8px] text-emerald-600">RANGE 20km</span>
        </div>
        <div className="flex items-center gap-2">
          {threatAlert && (
            <div className="flex items-center gap-1 text-red-400 animate-blink-alert">
              <WarningCircle size={10} weight="fill" />
              <span className="text-[8px] tracking-widest">THREAT DETECTED</span>
            </div>
          )}
          <span className="text-[8px] text-emerald-600">
            CONTACTS: {contacts.length}
          </span>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-crosshair"
          onClick={handleCanvasClick}
        />
        {/* Bearing labels */}
        <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] text-emerald-600/50">N</div>
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[8px] text-emerald-600/50">S</div>
        <div className="absolute left-1 top-1/2 -translate-y-1/2 text-[8px] text-emerald-600/50">W</div>
        <div className="absolute right-1 top-1/2 -translate-y-1/2 text-[8px] text-emerald-600/50">E</div>
      </div>

      {/* Selected contact info */}
      {selected && (
        <div className="absolute bottom-0 left-0 right-0 bg-black/90 border-t border-emerald-900/50 px-3 py-1.5">
          <div className="flex items-center gap-3 text-[9px]">
            <Target size={12} weight={selected.threat ? "fill" : "regular"} className={selected.threat ? "text-red-400" : "text-emerald-400"} />
            <span className={selected.threat ? "text-red-400" : "text-emerald-400"}>
              {selected.label}
            </span>
            <span className="text-emerald-600">|</span>
            <span className="text-emerald-500">{formatBearing(selected.bearing)}</span>
            <span className="text-emerald-600">|</span>
            <span className="text-emerald-500">{formatRange(selected.range)}</span>
            <span className="text-emerald-600">|</span>
            <span className="text-emerald-500">{formatSpeed(selected.speed)}</span>
            <span className="text-emerald-600">|</span>
            <span className="text-emerald-500">{formatAltitude(selected.altitude)}</span>
          </div>
        </div>
      )}
    </div>
  );
}