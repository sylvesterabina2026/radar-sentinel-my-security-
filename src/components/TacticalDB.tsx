import { useState, useMemo } from "react";
import {
  List,
  Sword,
  FlyingSaucer,
  Airplane,
  Anchor,
  MapPin,
  MagnifyingGlass,
  Shield,
  WarningCircle,
  X,
  CaretDown,
  Star,
} from "@phosphor-icons/react";
import { WEAPON_DB, type WeaponSpec } from "../utils/mockData";
import { playLockOn } from "../utils/audio";

const TYPE_ICONS: Record<WeaponSpec["type"], typeof Sword> = {
  missile: FlyingSaucer,
  artillery: MapPin,
  drone: Airplane,
  aircraft: Airplane,
  naval: Anchor,
  ground: Shield,
};

const TYPE_LABELS: Record<WeaponSpec["type"], string> = {
  missile: "MISSILE",
  artillery: "ARTILLERY",
  drone: "DRONE/UAV",
  aircraft: "AIRCRAFT",
  naval: "NAVAL",
  ground: "GROUND",
};

function ThreatMeter({ level }: { level: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`w-1.5 h-2 rounded-sm ${
            i <= level
              ? i >= 4
                ? "bg-red-500"
                : i >= 3
                ? "bg-yellow-500"
                : "bg-emerald-500"
              : "bg-emerald-900/50"
          }`}
        />
      ))}
    </div>
  );
}

export default function TacticalDB() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<WeaponSpec["type"] | "all">("all");
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponSpec | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "range" | "speed" | "threat">("threat");
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = useMemo(() => {
    let result = [...WEAPON_DB];
    if (typeFilter !== "all") {
      result = result.filter((w) => w.type === typeFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.origin.toLowerCase().includes(q) ||
          w.type.toLowerCase().includes(q) ||
          w.description.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case "name":
          cmp = a.name.localeCompare(b.name);
          break;
        case "range":
          cmp = a.range - b.range;
          break;
        case "speed":
          cmp = a.speed - b.speed;
          break;
        case "threat":
          cmp = a.threatLevel - b.threatLevel;
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
    return result;
  }, [search, typeFilter, sortBy, sortAsc]);

  const types: (WeaponSpec["type"] | "all")[] = [
    "all",
    "missile",
    "artillery",
    "drone",
    "aircraft",
    "naval",
    "ground",
  ];

  return (
    <div className="relative h-full w-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1 bg-black/60 border-b border-emerald-900/30">
        <div className="flex items-center gap-2">
          <List size={14} weight="fill" className="text-emerald-400" />
          <span className="text-[10px] tracking-widest font-bold text-emerald-400">
            TACTICAL DB / WEAPON ID
          </span>
          <span className="text-[8px] text-emerald-600">
            {filtered.length} / {WEAPON_DB.length} ENTRIES
          </span>
        </div>
        <div className="flex items-center gap-2">
          {selectedWeapon && (
            <button
              onClick={() => setSelectedWeapon(null)}
              className="text-[8px] px-2 py-0.5 rounded border border-emerald-900/50 text-emerald-600 hover:text-emerald-400 tracking-widest"
            >
              <X size={10} className="inline mr-1" />
              CLEAR
            </button>
          )}
        </div>
      </div>

      {/* Search & filters */}
      <div className="flex items-center gap-1 px-3 py-1 bg-black/40 border-b border-emerald-900/20">
        <div className="flex items-center gap-1 flex-1 bg-black/60 rounded border border-emerald-900/30 px-1.5 py-0.5">
          <MagnifyingGlass size={10} className="text-emerald-600" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="SEARCH WEAPONS..."
            className="bg-transparent text-[8px] text-emerald-400 placeholder-emerald-800 outline-none w-full tracking-widest"
          />
        </div>
        <div className="flex gap-0.5 overflow-x-auto">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-1.5 py-0.5 rounded text-[7px] tracking-widest whitespace-nowrap transition-colors uppercase ${
                typeFilter === t
                  ? "bg-emerald-950/50 text-emerald-400 border border-emerald-700/50"
                  : "text-emerald-700 hover:text-emerald-500 border border-transparent"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            setSortBy((prev) => (prev === "threat" ? "name" : prev === "name" ? "range" : prev === "range" ? "speed" : "threat"));
            setSortAsc((prev) => !prev);
          }}
          className="text-[7px] px-1 py-0.5 rounded text-emerald-600 hover:text-emerald-400 border border-transparent hover:border-emerald-900/50"
        >
          <ChevronDown size={10} className={sortAsc ? "rotate-180" : ""} />
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-1">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[9px] text-emerald-800">
            No matching entries
          </div>
        ) : selectedWeapon ? (
          /* Detail view */
          <div className="p-2 space-y-2">
            <div className="flex items-center gap-2">
              {(() => {
                const Icon = TYPE_ICONS[selectedWeapon.type];
                return <Icon size={18} weight="fill" className="text-emerald-400" />;
              })()}
              <div>
                <div className="text-[10px] font-bold text-emerald-400">{selectedWeapon.name}</div>
                <div className="text-[7px] text-emerald-600">{TYPE_LABELS[selectedWeapon.type]} | {selectedWeapon.origin}</div>
              </div>
              <div className="ml-auto">
                <ThreatMeter level={selectedWeapon.threatLevel} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 text-[8px]">
              <div className="bg-black/60 rounded border border-emerald-900/30 p-1.5">
                <div className="text-emerald-700 mb-0.5">RANGE</div>
                <div className="text-emerald-400 font-bold">{selectedWeapon.range} km</div>
              </div>
              <div className="bg-black/60 rounded border border-emerald-900/30 p-1.5">
                <div className="text-emerald-700 mb-0.5">SPEED</div>
                <div className="text-emerald-400 font-bold">Mach {selectedWeapon.speed}</div>
              </div>
              <div className="bg-black/60 rounded border border-emerald-900/30 p-1.5">
                <div className="text-emerald-700 mb-0.5">WARHEAD</div>
                <div className="text-emerald-400 font-bold">{selectedWeapon.warhead}</div>
              </div>
              <div className="bg-black/60 rounded border border-emerald-900/30 p-1.5">
                <div className="text-emerald-700 mb-0.5">GUIDANCE</div>
                <div className="text-emerald-400 font-bold">{selectedWeapon.guidance}</div>
              </div>
            </div>

            <div className="bg-black/60 rounded border border-emerald-900/30 p-1.5">
              <div className="text-[7px] text-emerald-700 mb-0.5">DESCRIPTION</div>
              <div className="text-[8px] text-emerald-500">{selectedWeapon.description}</div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[7px] text-emerald-700">THREAT ASSESSMENT:</span>
              <ThreatMeter level={selectedWeapon.threatLevel} />
              <span className="text-[7px] text-emerald-600">
                {selectedWeapon.threatLevel >= 4 ? "CRITICAL" : selectedWeapon.threatLevel >= 3 ? "ELEVATED" : "STANDARD"}
              </span>
            </div>
          </div>
        ) : (
          /* List view */
          <div className="space-y-0.5">
            {filtered.map((weapon) => {
              const Icon = TYPE_ICONS[weapon.type];
              return (
                <button
                  key={weapon.id}
                  onClick={() => {
                    setSelectedWeapon(weapon);
                    if (weapon.threatLevel >= 4) playLockOn();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded bg-black/40 hover:bg-emerald-950/20 transition-colors border border-transparent hover:border-emerald-900/30"
                >
                  <Icon size={14} weight="fill" className="text-emerald-500 shrink-0" />
                  <div className="flex-1 text-left min-w-0">
                    <div className="text-[8px] text-emerald-400 truncate">{weapon.name}</div>
                    <div className="text-[6px] text-emerald-700 truncate">{TYPE_LABELS[weapon.type]} | {weapon.origin}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ThreatMeter level={weapon.threatLevel} />
                    <span className="text-[6px] text-emerald-700">{weapon.range}km</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}