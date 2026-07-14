import { useState, useEffect, useCallback } from "react";
import {
  WifiHigh,
  WifiMedium,
  WifiLow,
  BatteryFull,
  BatteryMedium,
  BatteryLow,
  Clock,
  Crosshair,
  Waveform,
  DeviceMobileCamera,
  Sliders,
  List,
} from "@phosphor-icons/react";
import RadarScreen from "./components/RadarScreen";
import SensorsPanel from "./components/SensorsPanel";
import ThermalCamera from "./components/ThermalCamera";
import OpsControl from "./components/OpsControl";
import TacticalDB from "./components/TacticalDB";
import { initAudio, startAmbience, setMasterVolume } from "./utils/audio";

type Screen = "radar" | "sensors" | "thermal" | "ops" | "tactical";

const NAV_ITEMS: { key: Screen; label: string; icon: typeof Crosshair }[] = [
  { key: "radar", label: "RADAR", icon: Crosshair },
  { key: "sensors", label: "SENSORS", icon: Waveform },
  { key: "thermal", label: "THERMAL", icon: DeviceMobileCamera },
  { key: "ops", label: "OPS", icon: Sliders },
  { key: "tactical", label: "TACTICAL", icon: List },
];

function StatusBar() {
  const [time, setTime] = useState(new Date());
  const [signalBars, setSignalBars] = useState(3);
  const [battery, setBattery] = useState(87);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    const s = setInterval(() => setSignalBars(Math.floor(Math.random() * 3) + 1), 5000);
    const b = setInterval(() => setBattery(Math.max(10, battery - Math.floor(Math.random() * 3))), 15000);
    return () => {
      clearInterval(t);
      clearInterval(s);
      clearInterval(b);
    };
  }, [battery]);

  const WifiIcon = signalBars > 2 ? WifiHigh : signalBars > 1 ? WifiMedium : WifiLow;
  const BattIcon = battery > 70 ? BatteryFull : battery > 30 ? BatteryMedium : BatteryLow;

  return (
    <div className="flex items-center justify-between px-3 py-1.5 bg-black/90 border-b border-emerald-900/50 text-[10px] tracking-widest select-none">
      <div className="flex items-center gap-3">
        <span className="text-emerald-400 font-bold">AEGIS-20K</span>
        <span className="text-emerald-600">|</span>
        <span className="text-emerald-500/80">SYS:ONLINE</span>
        <span className="text-emerald-600">|</span>
        <span className="text-emerald-500/80">GPS: 34.05°N 118.25°W</span>
        <span className="text-emerald-600">|</span>
        <span className="text-emerald-500/80">MODE: ACTIVE</span>
      </div>
      <div className="flex items-center gap-3 text-emerald-400/80">
        <WifiIcon size={12} weight="fill" />
        <div className="flex items-center gap-1">
          <BattIcon size={12} weight="fill" />
          <span className="text-emerald-500">{battery}%</span>
        </div>
        <span className="text-emerald-600">|</span>
        <Clock size={10} className="text-emerald-500" />
        <span className="text-emerald-400">
          {time.toLocaleTimeString("en-US", { hour12: false })}
        </span>
        <span className="text-emerald-600">Z</span>
      </div>
    </div>
  );
}

function BottomNav({
  current,
  onNavigate,
}: {
  current: Screen;
  onNavigate: (s: Screen) => void;
}) {
  return (
    <div className="flex items-center justify-around bg-black/95 border-t border-emerald-900/50 px-2 py-1.5">
      {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          onClick={() => onNavigate(key)}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded transition-colors ${
            current === key
              ? "text-emerald-400 bg-emerald-950/50"
              : "text-emerald-700 hover:text-emerald-500"
          }`}
        >
          <Icon size={16} weight={current === key ? "fill" : "regular"} />
          <span className="text-[9px] tracking-widest">{label}</span>
        </button>
      ))}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("radar");
  const [scanActive, setScanActive] = useState(true);
  const [volume, setVolume] = useState(0.3);
  const [showVolume, setShowVolume] = useState(false);

  useEffect(() => {
    initAudio();
    startAmbience();
    setMasterVolume(volume);
    return () => {};
  }, [volume]);

  const renderScreen = useCallback(() => {
    switch (screen) {
      case "radar":
        return <RadarScreen active={scanActive} />;
      case "sensors":
        return <SensorsPanel />;
      case "thermal":
        return <ThermalCamera />;
      case "ops":
        return <OpsControl />;
      case "tactical":
        return <TacticalDB />;
      default:
        return <RadarScreen active={scanActive} />;
    }
  }, [screen, scanActive]);

  return (
    <div className="relative flex flex-col h-dvh w-dvw bg-black text-emerald-400 overflow-hidden tactical-grid">
      <StatusBar />
      <div className="flex-1 overflow-hidden relative">{renderScreen()}</div>
      <div className="relative">
        <BottomNav current={screen} onNavigate={setScreen} />
        <div className="absolute -top-7 right-3 flex items-center gap-2">
          <button
            onClick={() => setScanActive((p) => !p)}
            className={`text-[9px] px-2 py-0.5 rounded border tracking-widest transition-colors ${
              scanActive
                ? "border-emerald-500 text-emerald-400 bg-emerald-950/50"
                : "border-emerald-900/50 text-emerald-700"
            }`}
          >
            {scanActive ? "SCAN ACTIVE" : "SCAN HOLD"}
          </button>
          <button
            onClick={() => setShowVolume((p) => !p)}
            className="text-[9px] px-2 py-0.5 rounded border border-emerald-900/50 text-emerald-600 hover:text-emerald-400 tracking-widest"
          >
            VOL
          </button>
        </div>
        {showVolume && (
          <div className="absolute -top-16 right-3 bg-black/95 border border-emerald-900/50 rounded p-2 flex items-center gap-2">
            <span className="text-[9px] text-emerald-500">VOL</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-20 h-1 accent-emerald-500"
            />
          </div>
        )}
      </div>
    </div>
  );
}