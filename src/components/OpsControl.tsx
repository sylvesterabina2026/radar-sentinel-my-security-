import { useState, useEffect } from "react";
import {
  Sliders,
  Shield,
  Lightning,
  Rocket,
  NavigationArrow,
  Gear,
  ArrowsClockwise,
  Check,
  X,
} from "@phosphor-icons/react";
import { playAlert, playIntercept } from "../utils/audio";

interface SystemModule {
  id: string;
  name: string;
  status: "online" | "standby" | "offline" | "degraded";
  load: number; // 0-100
  description: string;
}

interface AlertEvent {
  id: string;
  time: string;
  message: string;
  severity: "critical" | "warning" | "info";
}

const MODULES: SystemModule[] = [
  { id: "radar", name: "AN/SPY-6 RADAR", status: "online", load: 67, description: "Active radar scanning at 20km range" },
  { id: "ew", name: "ES-5200 EW SUITE", status: "online", load: 43, description: "Electronic warfare countermeasures" },
  { id: "flir", name: "FLIR-STAR THERMAL", status: "online", load: 28, description: "Thermal imaging & tracking" },
  { id: "comms", name: "TACTICAL COMMS", status: "online", load: 55, description: "Secure datalink & voice comms" },
  { id: "weapons", name: "WEAPONS CONTROL", status: "standby", load: 12, description: "CIWS & missile launch systems" },
  { id: "iff", name: "IFF TRANSPONDER", status: "online", load: 8, description: "Identification friend or foe" },
  { id: "nav", name: "INERTIAL NAV", status: "online", load: 22, description: "GPS-denied inertial navigation" },
  { id: "cm", name: "CM DISPENSER", status: "standby", load: 5, description: "Chaff & flare countermeasures" },
  { id: "power", name: "POWER DISTRIBUTION", status: "online", load: 74, description: "Main & auxiliary power management" },
  { id: "cooling", name: "THERMAL COOLING", status: "degraded", load: 91, description: "Cryogenic cooling for IR sensors" },
];

function generateAlert(): AlertEvent {
  const severities: AlertEvent["severity"][] = ["critical", "warning", "info"];
  const messages = [
    "Unknown radar contact bearing 045° range 15km",
    "Electronic warfare countermeasure deployed",
    "Satellite uplink signal degraded",
    "IFF interrogation: negative response",
    "Thermal cooling system at 91% capacity",
    "Weapons system synced to radar track",
    "Network latency spike detected",
    "Automatic target recognition: MATCH",
    "GPS jamming detected on L1 band",
    "Friendly aircraft entering airspace",
  ];
  const now = new Date();
  return {
    id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    time: now.toLocaleTimeString("en-US", { hour12: false }),
    message: messages[Math.floor(Math.random() * messages.length)],
    severity: severities[Math.floor(Math.random() * severities.length)],
  };
}

export default function OpsControl() {
  const [modules, setModules] = useState(MODULES);
  const [alerts, setAlerts] = useState<AlertEvent[]>([]);
  const [selectedModule, setSelectedModule] = useState<SystemModule | null>(null);
  const [ewMode, setEwMode] = useState<"passive" | "active" | "recon">("passive");
  const [weaponStatus, setWeaponStatus] = useState<"safe" | "armed" | "fire">("safe");

  // Generate periodic alerts
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.5) {
        const alert = generateAlert();
        setAlerts((prev) => [alert, ...prev].slice(0, 20));
        if (alert.severity === "critical") {
          playAlert(1000, 0.15);
        }
      }
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Simulate module load changes
  useEffect(() => {
    const interval = setInterval(() => {
      setModules((prev) =>
        prev.map((m) => ({
          ...m,
          load: Math.max(0, Math.min(100, m.load + (Math.random() - 0.5) * 15)),
        }))
      );
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleModule = (id: string) => {
    setModules((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const newStatus = m.status === "online" ? "standby" : "online";
        if (newStatus === "online") playIntercept();
        return { ...m, status: newStatus };
      })
    );
  };

  const cycleWeaponStatus = () => {
    setWeaponStatus((prev) => {
      const next = prev === "safe" ? "armed" : prev === "armed" ? "fire" : "safe";
      if (next === "armed") playAlert(800, 0.2);
      if (next === "fire") playAlert(1200, 0.3);
      return next;
    });
  };

  const STATUS_COLORS: Record<SystemModule["status"], string> = {
    online: "text-emerald-400",
    standby: "text-yellow-500",
    offline: "text-red-500",
    degraded: "text-orange-400",
  };

  return (
    <div className="relative h-full w-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1 bg-black/60 border-b border-emerald-900/30">
        <div className="flex items-center gap-2">
          <Sliders size={14} weight="fill" className="text-emerald-400" />
          <span className="text-[10px] tracking-widest font-bold text-emerald-400">
            OPS CONTROL / CIC
          </span>
          <span className="text-[8px] text-emerald-600">MODE: {ewMode.toUpperCase()}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAlerts([])}
            className="text-[8px] px-2 py-0.5 rounded border border-emerald-900/50 text-emerald-600 hover:text-emerald-400 tracking-widest"
          >
            CLEAR
          </button>
          <span className="text-[8px] text-emerald-600">
            ALERTS: {alerts.length}
          </span>
        </div>
      </div>

      {/* Mode selector */}
      <div className="flex gap-1 px-3 py-1 bg-black/40 border-b border-emerald-900/20">
        {(["passive", "active", "recon"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setEwMode(m)}
            className={`px-2 py-0.5 rounded text-[7px] tracking-widest uppercase transition-colors ${
              ewMode === m
                ? "bg-emerald-950/50 text-emerald-400 border border-emerald-700/50"
                : "text-emerald-700 hover:text-emerald-500 border border-transparent"
            }`}
          >
            {m}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={cycleWeaponStatus}
            className={`px-2 py-0.5 rounded text-[7px] tracking-widest uppercase transition-colors border ${
              weaponStatus === "fire"
                ? "bg-red-950/50 text-red-400 border-red-700/50 animate-blink-alert"
                : weaponStatus === "armed"
                ? "bg-yellow-950/50 text-yellow-400 border-yellow-700/50"
                : "text-emerald-600 border-emerald-900/50 hover:text-emerald-400"
            }`}
          >
            <Rocket size={10} className="inline mr-1" />
            {weaponStatus}
          </button>
        </div>
      </div>

      {/* Main layout */}
      <div className="flex-1 grid grid-cols-2 gap-1 p-2 overflow-hidden">
        {/* System modules */}
        <div className="bg-black/60 rounded border border-emerald-900/30 p-1 overflow-y-auto">
          <div className="text-[8px] text-emerald-600 tracking-widest mb-1 flex items-center gap-1">
            <Gear size={10} />
            SYSTEM MODULES
          </div>
          <div className="space-y-0.5">
            {modules.map((mod) => (
              <button
                key={mod.id}
                onClick={() => setSelectedModule(selectedModule?.id === mod.id ? null : mod)}
                onDoubleClick={() => toggleModule(mod.id)}
                className={`w-full flex items-center justify-between px-1.5 py-1 rounded text-[7px] transition-colors ${
                  selectedModule?.id === mod.id
                    ? "bg-emerald-950/40"
                    : "hover:bg-emerald-950/20"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Shield
                    size={8}
                    weight={mod.status === "online" ? "fill" : "regular"}
                    className={STATUS_COLORS[mod.status]}
                  />
                  <span className="text-emerald-500">{mod.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={STATUS_COLORS[mod.status]}>
                    {mod.status.toUpperCase()}
                  </span>
                  <div className="w-12 h-1.5 bg-black/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        mod.load > 80
                          ? "bg-red-500"
                          : mod.load > 50
                          ? "bg-yellow-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${mod.load}%` }}
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
          {/* Selected module info */}
          {selectedModule && (
            <div className="mt-1 p-1.5 bg-black/60 rounded border border-emerald-900/30 text-[7px]">
              <div className="text-emerald-400 font-bold mb-0.5">{selectedModule.name}</div>
              <div className="text-emerald-600">{selectedModule.description}</div>
              <div className="flex items-center gap-2 mt-1">
                <span className={STATUS_COLORS[selectedModule.status]}>
                  STATUS: {selectedModule.status.toUpperCase()}
                </span>
                <span className="text-emerald-600">LOAD: {Math.round(selectedModule.load)}%</span>
              </div>
              <div className="text-emerald-700 mt-0.5">Double-click to toggle</div>
            </div>
          )}
        </div>

        {/* Alerts feed */}
        <div className="bg-black/60 rounded border border-emerald-900/30 p-1 overflow-y-auto">
          <div className="text-[8px] text-emerald-600 tracking-widest mb-1 flex items-center gap-1">
            <Lightning size={10} />
            ALERT FEED
          </div>
          <div className="space-y-0.5">
            {alerts.length === 0 && (
              <div className="text-[7px] text-emerald-800 text-center py-4">
                No active alerts
              </div>
            )}
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex items-start gap-1 px-1 py-0.5 rounded text-[7px] ${
                  alert.severity === "critical"
                    ? "bg-red-950/30 text-red-400"
                    : alert.severity === "warning"
                    ? "bg-yellow-950/20 text-yellow-500"
                    : "text-emerald-600"
                }`}
              >
                <span className="text-emerald-700 shrink-0">{alert.time}</span>
                <span>|</span>
                <span>{alert.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom system data */}
      <div className="bg-black/80 border-t border-emerald-900/30 px-3 py-1">
        <div className="flex items-center justify-between text-[7px] text-emerald-600">
          <div className="flex items-center gap-3">
            <NavigationArrow size={10} className="text-emerald-500" />
            <span>HDG: 247°</span>
            <span>SPD: 18 kts</span>
            <span>POS: 34.0522°N 118.2437°W</span>
          </div>
          <div className="flex items-center gap-2">
            <ArrowsClockwise size={10} />
            <span>UPTIME: {Math.floor(Math.random() * 100)}h {Math.floor(Math.random() * 60)}m</span>
          </div>
        </div>
      </div>
    </div>
  );
}