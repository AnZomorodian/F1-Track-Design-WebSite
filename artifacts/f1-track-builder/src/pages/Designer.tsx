import React, { useState, useEffect, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGetTrack, useCreateTrack, useUpdateTrack, TrackData, WaypointSector } from "@workspace/api-client-react";
import { TrackMap } from "@/components/track/TrackMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Save, MousePointer2, FlagTriangleRight, CheckCircle2,
  Trash2, PlusCircle, MapPin, Sparkles, Zap, Gauge,
  Wand2, Layers, ChevronDown,
} from "lucide-react";
import { generateRandomTrack, TEMPLATES, GeneratorStyle } from "@/lib/track-generator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ToolMode =
  | "ADD_WAYPOINT"
  | "MARK_CORNER"
  | "SET_START"
  | "SELECT"
  | "ADD_DRS"
  | "ADD_SPEED_TRAP";

const EMPTY_TRACK: TrackData = {
  waypoints: [],
  corners: [],
  drsZones: [],
  speedTraps: [],
  startWaypointIndex: -1,
  closed: false,
};

const SNAP = 10;

export function Designer() {
  const params = useParams();
  const trackId = params.id;
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const [mode, setMode] = useState<ToolMode>("ADD_WAYPOINT");
  const [trackData, setTrackData] = useState<TrackData>(EMPTY_TRACK);
  const [name, setName] = useState("Untitled Circuit");
  const [country, setCountry] = useState("Unknown");
  const [description, setDescription] = useState("");
  const [snapToGrid, setSnapToGrid] = useState(true);

  const [selectedWp, setSelectedWp] = useState<number | null>(null);
  const [drsStartWp, setDrsStartWp] = useState<number | null>(null);

  const { data: serverTrack } = useGetTrack(trackId || "", {
    query: { enabled: !!trackId },
  });

  const createTrack = useCreateTrack();
  const updateTrack = useUpdateTrack();

  useEffect(() => {
    if (!user) {
      toast.error("You must be logged in to use the designer");
      setLocation("/login");
    }
  }, [user, setLocation]);

  useEffect(() => {
    if (serverTrack) {
      setTrackData(serverTrack.data);
      setName(serverTrack.name);
      setCountry(serverTrack.country);
      setDescription(serverTrack.description);
    } else if (!trackId) {
      const savedDraft = localStorage.getItem("apex.draft");
      if (savedDraft) {
        try {
          const draft = JSON.parse(savedDraft);
          setTrackData(draft.data || EMPTY_TRACK);
          setName(draft.name || "Untitled Circuit");
          setCountry(draft.country || "");
        } catch (e) {
          // ignore
        }
      }
    }
  }, [serverTrack, trackId]);

  useEffect(() => {
    if (!trackId) {
      localStorage.setItem(
        "apex.draft",
        JSON.stringify({ name, country, data: trackData }),
      );
    }
  }, [trackData, name, country, trackId]);

  const svgRef = useRef<SVGSVGElement>(null);

  const getCanvasCoords = (e: React.MouseEvent | MouseEvent) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const CTM = svgRef.current.getScreenCTM();
    if (!CTM) return { x: 0, y: 0 };
    let x = (e.clientX - CTM.e) / CTM.a;
    let y = (e.clientY - CTM.f) / CTM.d;
    if (snapToGrid) {
      x = Math.round(x / SNAP) * SNAP;
      y = Math.round(y / SNAP) * SNAP;
    }
    return { x, y };
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (dragJustHappened.current) {
      dragJustHappened.current = false;
      return;
    }
    const { x, y } = getCanvasCoords(e);

    if (mode === "ADD_WAYPOINT") {
      const lastWp = trackData.waypoints[trackData.waypoints.length - 1];
      const sector = lastWp ? lastWp.sector : 1;
      setTrackData({
        ...trackData,
        waypoints: [
          ...trackData.waypoints,
          { x, y, sector: sector as WaypointSector },
        ],
      });
      setSelectedWp(trackData.waypoints.length);
    } else {
      setSelectedWp(null);
    }
  };

  const handleWaypointClick = (index: number) => {
    if (mode === "SELECT" || mode === "ADD_WAYPOINT") {
      setSelectedWp(index);
    } else if (mode === "MARK_CORNER") {
      const existing = trackData.corners.find((c) => c.waypointIndex === index);
      let newCorners = [...trackData.corners];
      if (existing) {
        newCorners = newCorners.filter((c) => c.waypointIndex !== index);
      } else {
        newCorners.push({ waypointIndex: index, number: newCorners.length + 1 });
      }
      newCorners.sort((a, b) => a.waypointIndex - b.waypointIndex);
      newCorners = newCorners.map((c, i) => ({ ...c, number: i + 1 }));
      setTrackData({ ...trackData, corners: newCorners });
    } else if (mode === "SET_START") {
      setTrackData({ ...trackData, startWaypointIndex: index });
      toast.success(`Start/Finish set at waypoint ${index}`);
    } else if (mode === "ADD_SPEED_TRAP") {
      const exists = trackData.speedTraps.some((s) => s.waypointIndex === index);
      const newTraps = exists
        ? trackData.speedTraps.filter((s) => s.waypointIndex !== index)
        : [
            ...trackData.speedTraps,
            { waypointIndex: index, label: `Speed Trap ${trackData.speedTraps.length + 1}` },
          ];
      setTrackData({ ...trackData, speedTraps: newTraps });
    } else if (mode === "ADD_DRS") {
      if (drsStartWp === null) {
        setDrsStartWp(index);
        toast.message("DRS start set", { description: "Now click the end waypoint of the DRS zone." });
      } else {
        const detection = (drsStartWp - 1 + trackData.waypoints.length) % trackData.waypoints.length;
        const newDrs = [
          ...trackData.drsZones,
          {
            detectionWaypointIndex: detection,
            zoneStartWaypointIndex: drsStartWp,
            zoneEndWaypointIndex: index,
            label: `DRS ${trackData.drsZones.length + 1}`,
          },
        ];
        setTrackData({ ...trackData, drsZones: newDrs });
        setDrsStartWp(null);
        toast.success(`DRS zone added`);
      }
    }
  };

  const dragging = useRef(false);
  const dragJustHappened = useRef(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (
      dragging.current &&
      selectedWp !== null &&
      (mode === "SELECT" || mode === "ADD_WAYPOINT")
    ) {
      const { x, y } = getCanvasCoords(e);
      const newWps = [...trackData.waypoints];
      if (
        newWps[selectedWp] &&
        (newWps[selectedWp].x !== x || newWps[selectedWp].y !== y)
      ) {
        newWps[selectedWp] = { ...newWps[selectedWp], x, y };
        setTrackData({ ...trackData, waypoints: newWps });
        dragJustHappened.current = true;
      }
    }
  };

  const handleDelete = () => {
    if (selectedWp === null) return;
    const idx = selectedWp;
    const newWps = trackData.waypoints.filter((_, i) => i !== idx);

    let newCorners = trackData.corners
      .filter((c) => c.waypointIndex !== idx)
      .map((c) => ({
        ...c,
        waypointIndex: c.waypointIndex > idx ? c.waypointIndex - 1 : c.waypointIndex,
      }));
    newCorners = newCorners.map((c, i) => ({ ...c, number: i + 1 }));

    const newSpeed = trackData.speedTraps
      .filter((s) => s.waypointIndex !== idx)
      .map((s) => ({
        ...s,
        waypointIndex: s.waypointIndex > idx ? s.waypointIndex - 1 : s.waypointIndex,
      }));

    const newDrs = trackData.drsZones
      .filter(
        (d) =>
          d.detectionWaypointIndex !== idx &&
          d.zoneStartWaypointIndex !== idx &&
          d.zoneEndWaypointIndex !== idx,
      )
      .map((d) => ({
        ...d,
        detectionWaypointIndex:
          d.detectionWaypointIndex > idx ? d.detectionWaypointIndex - 1 : d.detectionWaypointIndex,
        zoneStartWaypointIndex:
          d.zoneStartWaypointIndex > idx ? d.zoneStartWaypointIndex - 1 : d.zoneStartWaypointIndex,
        zoneEndWaypointIndex:
          d.zoneEndWaypointIndex > idx ? d.zoneEndWaypointIndex - 1 : d.zoneEndWaypointIndex,
      }));

    let newStart = trackData.startWaypointIndex;
    if (newStart === idx) newStart = -1;
    else if (newStart > idx) newStart--;

    setTrackData({
      ...trackData,
      waypoints: newWps,
      corners: newCorners,
      speedTraps: newSpeed,
      drsZones: newDrs,
      startWaypointIndex: newStart,
    });
    setSelectedWp(null);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (e.key === "Backspace" || e.key === "Delete") {
        handleDelete();
      } else if (e.key === "v") setMode("SELECT");
      else if (e.key === "a") setMode("ADD_WAYPOINT");
      else if (e.key === "c") setMode("MARK_CORNER");
      else if (e.key === "s") setMode("SET_START");
      else if (e.key === "d") setMode("ADD_DRS");
      else if (e.key === "t") setMode("ADD_SPEED_TRAP");
      else if (e.key === "Escape") {
        setSelectedWp(null);
        setDrsStartWp(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedWp, trackData]);

  const handleSave = async () => {
    if (!user) return;
    if (trackData.waypoints.length < 3) {
      toast.error("A track needs at least 3 waypoints");
      return;
    }
    try {
      if (trackId) {
        await updateTrack.mutateAsync({
          trackId,
          data: { name, country, description, data: trackData },
        });
        toast.success("Track updated");
      } else {
        const res = await createTrack.mutateAsync({
          data: { name, country, description, authorId: user.id, data: trackData },
        });
        toast.success("Track created");
        localStorage.removeItem("apex.draft");
        setLocation(`/designer/${res.id}`);
      }
    } catch (e) {
      toast.error("Failed to save track");
    }
  };

  const handleGenerate = (style: GeneratorStyle) => {
    const newTrack = generateRandomTrack(style);
    setTrackData(newTrack);
    setSelectedWp(null);
    setDrsStartWp(null);
    setName(generateTrackName(style));
    if (!country || country === "Unknown") setCountry(randomCountry());
    toast.success(`Generated a ${style} circuit`, {
      description: `${newTrack.waypoints.length} waypoints, ${newTrack.corners.length} corners`,
    });
  };

  const handleTemplate = (key: string) => {
    setTrackData(TEMPLATES[key]());
    setSelectedWp(null);
  };

  // Stats
  const totalLength = (() => {
    const wps = trackData.waypoints;
    if (wps.length < 2) return 0;
    let len = 0;
    for (let i = 0; i < wps.length - (trackData.closed ? 0 : 1); i++) {
      const a = wps[i];
      const b = wps[(i + 1) % wps.length];
      len += Math.hypot(b.x - a.x, b.y - a.y);
    }
    // Convert SVG units → meters (rough, 1 unit = 5m)
    return Math.round((len * 5) / 100) * 100;
  })();

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-background">
      {/* Topbar */}
      <div className="h-14 border-b border-border bg-card/50 px-4 flex items-center justify-between gap-4 flex-shrink-0">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-1 h-8 bg-primary rounded-full shadow-[0_0_12px_var(--color-primary)]" />
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="font-bold text-lg max-w-[260px] h-9 bg-transparent border-transparent focus-visible:bg-muted focus-visible:border-border"
          />
          <Input
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="Country..."
            className="text-sm max-w-[150px] h-9 bg-transparent border-transparent focus-visible:bg-muted focus-visible:border-border font-mono"
          />
        </div>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                className="font-mono text-xs uppercase tracking-wider bg-gradient-to-r from-primary to-secondary text-white hover:opacity-90 border-0 shadow-[0_0_20px_-5px_var(--color-primary)]"
                data-testid="button-generate"
              >
                <Wand2 className="w-4 h-4 mr-1.5" />
                Auto-Generate
                <ChevronDown className="w-3 h-3 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Generate a Random Circuit
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleGenerate("balanced")}>
                <Sparkles className="w-4 h-4 mr-2 text-primary" />
                <div className="flex flex-col">
                  <span className="font-mono text-xs">Balanced</span>
                  <span className="text-[10px] text-muted-foreground">Mix of straights & corners</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleGenerate("twisty")}>
                <Layers className="w-4 h-4 mr-2 text-secondary" />
                <div className="flex flex-col">
                  <span className="font-mono text-xs">Twisty</span>
                  <span className="text-[10px] text-muted-foreground">Many tight corners</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleGenerate("fast")}>
                <Zap className="w-4 h-4 mr-2 text-yellow-400" />
                <div className="flex flex-col">
                  <span className="font-mono text-xs">Fast</span>
                  <span className="text-[10px] text-muted-foreground">Long straights, sweeping turns</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleGenerate("street")}>
                <Gauge className="w-4 h-4 mr-2 text-orange-400" />
                <div className="flex flex-col">
                  <span className="font-mono text-xs">Street</span>
                  <span className="text-[10px] text-muted-foreground">Tight, technical layout</span>
                </div>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Templates
              </DropdownMenuLabel>
              {Object.keys(TEMPLATES).map((key) => (
                <DropdownMenuItem key={key} onClick={() => handleTemplate(key)}>
                  <FlagTriangleRight className="w-4 h-4 mr-2 text-muted-foreground" />
                  <span className="font-mono text-xs">{key}</span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  setTrackData(EMPTY_TRACK);
                  setSelectedWp(null);
                }}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                <span className="font-mono text-xs">Clear All</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            size="sm"
            onClick={handleSave}
            disabled={createTrack.isPending || updateTrack.isPending}
            className="font-mono font-bold uppercase tracking-wider"
            data-testid="button-save"
          >
            <Save className="w-4 h-4 mr-2" /> Save
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Toolbar */}
        <div className="w-16 border-r border-border bg-card/30 flex flex-col items-center py-4 gap-2">
          <ToolButton
            active={mode === "SELECT"}
            onClick={() => setMode("SELECT")}
            icon={<MousePointer2 />}
            label="Select (V)"
          />
          <ToolButton
            active={mode === "ADD_WAYPOINT"}
            onClick={() => setMode("ADD_WAYPOINT")}
            icon={<PlusCircle />}
            label="Add WP (A)"
          />
          <div className="w-8 h-px bg-border my-1" />
          <ToolButton
            active={mode === "MARK_CORNER"}
            onClick={() => setMode("MARK_CORNER")}
            icon={<FlagTriangleRight />}
            label="Corner (C)"
          />
          <ToolButton
            active={mode === "SET_START"}
            onClick={() => setMode("SET_START")}
            icon={<CheckCircle2 />}
            label="Start/Finish (S)"
          />
          <ToolButton
            active={mode === "ADD_DRS"}
            onClick={() => {
              setMode("ADD_DRS");
              setDrsStartWp(null);
            }}
            icon={<Zap />}
            label="DRS Zone (D)"
            color="#10ff5b"
          />
          <ToolButton
            active={mode === "ADD_SPEED_TRAP"}
            onClick={() => setMode("ADD_SPEED_TRAP")}
            icon={<Gauge />}
            label="Speed Trap (T)"
            color="#ff2a6d"
          />

          <div className="flex-1" />

          <ToolButton
            active={trackData.closed}
            onClick={() =>
              setTrackData({ ...trackData, closed: !trackData.closed })
            }
            icon={<MapPin />}
            label={trackData.closed ? "Loop closed" : "Open ends"}
          />
        </div>

        {/* Canvas */}
        <div
          className="flex-1 relative bg-[#0a0a0c] overflow-hidden"
          onMouseDown={() => {
            dragging.current = true;
            dragJustHappened.current = false;
          }}
          onMouseUp={() => {
            dragging.current = false;
          }}
          onMouseLeave={() => {
            dragging.current = false;
          }}
          onMouseMove={handleMouseMove}
        >
          {/* Subtle radial vignette */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.6) 100%)",
            }}
          />
          <svg
            ref={svgRef}
            viewBox="0 0 1000 600"
            preserveAspectRatio="xMidYMid meet"
            className={`w-full h-full ${
              mode === "ADD_WAYPOINT" ? "cursor-crosshair" : "cursor-default"
            }`}
            onClick={handleCanvasClick}
          >
            <TrackMap
              track={trackData}
              interactive={true}
              noWrapper
              onWaypointClick={handleWaypointClick}
              selectedWaypoint={selectedWp}
              highlightedWaypoint={drsStartWp}
            />
          </svg>

          {/* Mode hint */}
          <div className="absolute top-4 left-4 bg-background/80 backdrop-blur border border-border px-3 py-1.5 rounded text-xs font-mono text-foreground pointer-events-none">
            <span className="text-primary mr-2">●</span>
            {modeLabel(mode)}
            {mode === "ADD_DRS" && drsStartWp !== null && (
              <span className="text-secondary ml-2">→ pick end WP</span>
            )}
          </div>

          {/* Stats */}
          <div className="absolute bottom-4 right-4 bg-background/80 backdrop-blur border border-border px-3 py-2 rounded text-xs font-mono text-muted-foreground pointer-events-none flex gap-4">
            <span>
              <span className="text-foreground">{trackData.waypoints.length}</span> WPS
            </span>
            <span>
              <span className="text-foreground">{trackData.corners.length}</span> CORNERS
            </span>
            <span>
              <span className="text-foreground">{trackData.drsZones.length}</span> DRS
            </span>
            <span className="text-primary">~{(totalLength / 1000).toFixed(2)} km</span>
          </div>

          {/* Snap toggle */}
          <div className="absolute bottom-4 left-4 flex items-center gap-2">
            <button
              onClick={() => setSnapToGrid((v) => !v)}
              className={`text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded border ${
                snapToGrid
                  ? "border-primary text-primary bg-primary/10"
                  : "border-border text-muted-foreground"
              }`}
            >
              Snap {snapToGrid ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        {/* Inspector */}
        <div className="w-72 border-l border-border bg-card/30 p-4 flex flex-col overflow-y-auto">
          <h3 className="font-bold uppercase tracking-wider mb-3 text-sm border-b border-border/50 pb-2">
            Inspector
          </h3>

          {selectedWp !== null && trackData.waypoints[selectedWp] ? (
            <div className="space-y-4">
              <div className="text-xs font-mono text-primary mb-1">
                ◉ Waypoint #{selectedWp}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] uppercase text-muted-foreground font-mono">X</label>
                  <Input
                    type="number"
                    value={Math.round(trackData.waypoints[selectedWp].x)}
                    onChange={(e) => {
                      const wps = [...trackData.waypoints];
                      wps[selectedWp] = { ...wps[selectedWp], x: Number(e.target.value) };
                      setTrackData({ ...trackData, waypoints: wps });
                    }}
                    className="h-8 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase text-muted-foreground font-mono">Y</label>
                  <Input
                    type="number"
                    value={Math.round(trackData.waypoints[selectedWp].y)}
                    onChange={(e) => {
                      const wps = [...trackData.waypoints];
                      wps[selectedWp] = { ...wps[selectedWp], y: Number(e.target.value) };
                      setTrackData({ ...trackData, waypoints: wps });
                    }}
                    className="h-8 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase text-muted-foreground mb-1 block font-mono">
                  Sector
                </label>
                <div className="flex gap-1">
                  {[1, 2, 3].map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={
                        trackData.waypoints[selectedWp].sector === s ? "default" : "outline"
                      }
                      className={`flex-1 h-8 font-mono text-xs ${
                        trackData.waypoints[selectedWp].sector === s
                          ? s === 1
                            ? "bg-[#ff0033] hover:bg-[#ff0033]/90 text-white border-0"
                            : s === 2
                              ? "bg-[#00d4ff] hover:bg-[#00d4ff]/90 text-black border-0"
                              : "bg-[#ffd400] hover:bg-[#ffd400]/90 text-black border-0"
                          : ""
                      }`}
                      onClick={() => {
                        const wps = [...trackData.waypoints];
                        wps[selectedWp] = { ...wps[selectedWp], sector: s as WaypointSector };
                        setTrackData({ ...trackData, waypoints: wps });
                      }}
                    >
                      S{s}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="border-t border-border/40 pt-3 space-y-2 text-xs font-mono">
                {trackData.corners.find((c) => c.waypointIndex === selectedWp) && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Corner #</span>
                    <span className="text-foreground">
                      {trackData.corners.find((c) => c.waypointIndex === selectedWp)?.number}
                    </span>
                  </div>
                )}
                {trackData.startWaypointIndex === selectedWp && (
                  <div className="text-secondary">★ Start/Finish line</div>
                )}
                {trackData.speedTraps.some((s) => s.waypointIndex === selectedWp) && (
                  <div className="text-pink-400">⚡ Speed trap</div>
                )}
              </div>

              <Button
                variant="destructive"
                size="sm"
                className="w-full mt-2"
                onClick={handleDelete}
              >
                <Trash2 className="w-4 h-4 mr-2" /> Delete (Del)
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs text-muted-foreground font-mono leading-relaxed">
                <div className="mb-2 text-foreground font-bold">CIRCUIT OVERVIEW</div>
                <div className="grid grid-cols-2 gap-y-1.5">
                  <div>Waypoints</div>
                  <div className="text-foreground text-right">{trackData.waypoints.length}</div>
                  <div>Corners</div>
                  <div className="text-foreground text-right">{trackData.corners.length}</div>
                  <div>DRS Zones</div>
                  <div className="text-foreground text-right">{trackData.drsZones.length}</div>
                  <div>Speed Traps</div>
                  <div className="text-foreground text-right">{trackData.speedTraps.length}</div>
                  <div>Length</div>
                  <div className="text-primary text-right">~{(totalLength / 1000).toFixed(2)} km</div>
                  <div>Status</div>
                  <div className={`text-right ${trackData.closed ? "text-secondary" : "text-yellow-400"}`}>
                    {trackData.closed ? "CLOSED" : "OPEN"}
                  </div>
                </div>
              </div>

              <div className="border-t border-border/40 pt-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mb-2">
                  Description
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell the story of your circuit..."
                  className="w-full h-20 bg-muted/30 border border-border rounded p-2 text-xs font-mono resize-none focus:outline-none focus:border-primary"
                />
              </div>

              <div className="border-t border-border/40 pt-3 text-[10px] font-mono text-muted-foreground space-y-1.5">
                <div className="text-foreground uppercase tracking-wider mb-1.5">
                  Shortcuts
                </div>
                <div className="flex justify-between"><span>Select</span><kbd className="px-1.5 py-0.5 bg-muted rounded">V</kbd></div>
                <div className="flex justify-between"><span>Add Waypoint</span><kbd className="px-1.5 py-0.5 bg-muted rounded">A</kbd></div>
                <div className="flex justify-between"><span>Mark Corner</span><kbd className="px-1.5 py-0.5 bg-muted rounded">C</kbd></div>
                <div className="flex justify-between"><span>Start/Finish</span><kbd className="px-1.5 py-0.5 bg-muted rounded">S</kbd></div>
                <div className="flex justify-between"><span>DRS Zone</span><kbd className="px-1.5 py-0.5 bg-muted rounded">D</kbd></div>
                <div className="flex justify-between"><span>Speed Trap</span><kbd className="px-1.5 py-0.5 bg-muted rounded">T</kbd></div>
                <div className="flex justify-between"><span>Delete</span><kbd className="px-1.5 py-0.5 bg-muted rounded">Del</kbd></div>
              </div>

              {(trackData.drsZones.length > 0 || trackData.speedTraps.length > 0) && (
                <div className="border-t border-border/40 pt-3 space-y-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                    Zones
                  </div>
                  {trackData.drsZones.map((d, idx) => (
                    <div
                      key={`drs-${idx}`}
                      className="flex items-center justify-between text-xs font-mono bg-green-500/10 border border-green-500/30 rounded px-2 py-1"
                    >
                      <span className="text-green-400">⚡ {d.label}</span>
                      <button
                        onClick={() =>
                          setTrackData({
                            ...trackData,
                            drsZones: trackData.drsZones.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-muted-foreground hover:text-destructive"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {trackData.speedTraps.map((s, idx) => (
                    <div
                      key={`st-${idx}`}
                      className="flex items-center justify-between text-xs font-mono bg-pink-500/10 border border-pink-500/30 rounded px-2 py-1"
                    >
                      <span className="text-pink-400">⏱ {s.label}</span>
                      <button
                        onClick={() =>
                          setTrackData({
                            ...trackData,
                            speedTraps: trackData.speedTraps.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-muted-foreground hover:text-destructive"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToolButton({
  active,
  onClick,
  icon,
  label,
  color,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  color?: string;
}) {
  return (
    <Button
      variant={active ? "default" : "ghost"}
      size="icon"
      onClick={onClick}
      className={`w-10 h-10 rounded-lg ${
        active
          ? "bg-primary text-primary-foreground shadow-[0_0_15px_-3px_var(--color-primary)]"
          : "text-muted-foreground hover:text-foreground"
      }`}
      style={active && color ? { background: color, color: "#000", boxShadow: `0 0 15px -3px ${color}` } : undefined}
      title={label}
    >
      {icon}
    </Button>
  );
}

function modeLabel(mode: ToolMode): string {
  switch (mode) {
    case "SELECT":
      return "SELECT — drag waypoints";
    case "ADD_WAYPOINT":
      return "ADD WAYPOINT — click canvas";
    case "MARK_CORNER":
      return "MARK CORNER — click waypoint";
    case "SET_START":
      return "SET START/FINISH — click waypoint";
    case "ADD_DRS":
      return "ADD DRS ZONE — click start, then end";
    case "ADD_SPEED_TRAP":
      return "ADD SPEED TRAP — click waypoint";
  }
}

const TRACK_PREFIXES = [
  "Apex", "Crimson", "Neon", "Velocity", "Phoenix", "Thunder",
  "Stellar", "Nebula", "Carbon", "Titan", "Ember", "Vector",
];
const TRACK_SUFFIXES = [
  "Park", "Speedway", "Circuit", "Raceway", "Bay", "Ridge",
  "International", "Grand Prix", "Motorsports", "Heights",
];
const COUNTRIES = [
  "Japan", "Italy", "Brazil", "UK", "Belgium", "Singapore", "USA",
  "France", "Australia", "Spain", "Netherlands", "UAE", "Qatar",
];

function generateTrackName(style: GeneratorStyle): string {
  const prefix = TRACK_PREFIXES[Math.floor(Math.random() * TRACK_PREFIXES.length)];
  const suffix = TRACK_SUFFIXES[Math.floor(Math.random() * TRACK_SUFFIXES.length)];
  return `${prefix} ${suffix}`;
}

function randomCountry(): string {
  return COUNTRIES[Math.floor(Math.random() * COUNTRIES.length)];
}
