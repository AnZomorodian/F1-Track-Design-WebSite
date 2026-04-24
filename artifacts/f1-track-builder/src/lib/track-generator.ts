import type { TrackData, WaypointSector } from "@workspace/api-client-react";

interface Point { x: number; y: number; }

const CANVAS_W = 1000;
const CANVAS_H = 600;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function randInt(min: number, max: number) {
  return Math.floor(rand(min, max + 1));
}

function smoothPolyline(points: Point[], iterations = 2): Point[] {
  let pts = points.slice();
  for (let it = 0; it < iterations; it++) {
    const next: Point[] = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const curr = pts[i];
      const nxt = pts[(i + 1) % pts.length];
      next.push({
        x: curr.x * 0.5 + (prev.x + nxt.x) * 0.25,
        y: curr.y * 0.5 + (prev.y + nxt.y) * 0.25,
      });
    }
    pts = next;
  }
  return pts;
}

function distance(a: Point, b: Point) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function turnAngleAt(points: Point[], i: number): number {
  const n = points.length;
  const prev = points[(i - 1 + n) % n];
  const curr = points[i];
  const next = points[(i + 1) % n];
  const a1 = Math.atan2(curr.y - prev.y, curr.x - prev.x);
  const a2 = Math.atan2(next.y - curr.y, next.x - curr.x);
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return Math.abs(d);
}

export type GeneratorStyle = "balanced" | "twisty" | "fast" | "street";

export function generateRandomTrack(style: GeneratorStyle = "balanced"): TrackData {
  const cx = CANVAS_W / 2;
  const cy = CANVAS_H / 2;

  const config = {
    balanced: { count: randInt(12, 16), rxBase: 360, ryBase: 220, jitter: 0.45, smooth: 2 },
    twisty:   { count: randInt(16, 22), rxBase: 340, ryBase: 220, jitter: 0.65, smooth: 1 },
    fast:     { count: randInt(9, 12),  rxBase: 380, ryBase: 230, jitter: 0.25, smooth: 3 },
    street:   { count: randInt(14, 20), rxBase: 350, ryBase: 220, jitter: 0.55, smooth: 1 },
  }[style];

  const count = config.count;
  // Generate base angles uniformly with small noise so points spread around
  const baseAngles: number[] = [];
  for (let i = 0; i < count; i++) {
    const slice = (Math.PI * 2) / count;
    const a = i * slice + rand(-slice * 0.25, slice * 0.25);
    baseAngles.push(a);
  }

  // Place points on noisy ellipse
  const rawPoints: Point[] = baseAngles.map((a) => {
    const rx = config.rxBase * (1 + rand(-config.jitter, config.jitter) * 0.5);
    const ry = config.ryBase * (1 + rand(-config.jitter, config.jitter) * 0.5);
    return {
      x: cx + Math.cos(a) * rx,
      y: cy + Math.sin(a) * ry,
    };
  });

  // Clamp inside canvas with a margin
  const margin = 60;
  rawPoints.forEach((p) => {
    p.x = Math.max(margin, Math.min(CANVAS_W - margin, p.x));
    p.y = Math.max(margin, Math.min(CANVAS_H - margin, p.y));
  });

  let points = smoothPolyline(rawPoints, config.smooth);

  // Sectors: distribute evenly along the loop (by index, since waypoints are roughly evenly spaced)
  const n = points.length;
  const s1End = Math.floor(n / 3);
  const s2End = Math.floor((n * 2) / 3);
  const waypoints = points.map((p, i) => {
    let sector: WaypointSector = 1;
    if (i >= s1End && i < s2End) sector = 2;
    else if (i >= s2End) sector = 3;
    return { x: Math.round(p.x), y: Math.round(p.y), sector };
  });

  // Corners: detect waypoints with high turn angle
  const turns = points.map((_, i) => ({ i, angle: turnAngleAt(points, i) }));
  // Threshold based on style
  const threshold = style === "fast" ? 0.35 : style === "twisty" ? 0.18 : 0.25;
  const cornerCandidates = turns
    .filter((t) => t.angle > threshold)
    .sort((a, b) => a.i - b.i);

  const corners = cornerCandidates.map((t, idx) => ({
    waypointIndex: t.i,
    number: idx + 1,
  }));

  // Speed trap on the longest straight (segment with smallest turn at start AND end)
  const segmentLengths = points.map((p, i) => distance(p, points[(i + 1) % n]));
  let speedTrapIdx = 0;
  let longest = 0;
  for (let i = 0; i < n; i++) {
    if (segmentLengths[i] > longest) {
      longest = segmentLengths[i];
      speedTrapIdx = (i + 1) % n; // waypoint at the end of straight
    }
  }
  const speedTraps = [{ waypointIndex: speedTrapIdx, label: "Speed Trap" }];

  // DRS zones: pick 1-2 long straights
  const sortedByLength = segmentLengths
    .map((l, i) => ({ i, l }))
    .sort((a, b) => b.l - a.l);
  const drsCount = Math.min(2, sortedByLength.length);
  const drsZones = [];
  const usedSegments = new Set<number>();
  for (let k = 0; k < drsCount; k++) {
    const seg = sortedByLength[k].i;
    if (usedSegments.has(seg)) continue;
    usedSegments.add(seg);
    const start = seg;
    const end = (seg + 1) % n;
    const detection = (start - 1 + n) % n;
    drsZones.push({
      detectionWaypointIndex: detection,
      zoneStartWaypointIndex: start,
      zoneEndWaypointIndex: end,
      label: `DRS ${k + 1}`,
    });
  }

  // Pick start near a long straight (first DRS zone if exists, else waypoint 0)
  const startWaypointIndex = drsZones.length > 0
    ? drsZones[0].zoneStartWaypointIndex
    : 0;

  return {
    waypoints,
    corners,
    drsZones,
    speedTraps,
    startWaypointIndex,
    closed: true,
  };
}

// Pre-built templates for "starter" tracks
export const TEMPLATES: Record<string, () => TrackData> = {
  Oval: () => ({
    waypoints: [
      { x: 300, y: 100, sector: 1 }, { x: 700, y: 100, sector: 1 },
      { x: 900, y: 300, sector: 2 }, { x: 700, y: 500, sector: 2 },
      { x: 300, y: 500, sector: 3 }, { x: 100, y: 300, sector: 3 },
    ],
    corners: [
      { waypointIndex: 2, number: 1 }, { waypointIndex: 3, number: 2 },
      { waypointIndex: 5, number: 3 }, { waypointIndex: 0, number: 4 },
    ],
    drsZones: [{ detectionWaypointIndex: 5, zoneStartWaypointIndex: 0, zoneEndWaypointIndex: 1, label: "DRS 1" }],
    speedTraps: [{ waypointIndex: 1, label: "Speed Trap" }],
    startWaypointIndex: 0,
    closed: true,
  }),
  "Figure-8": () => {
    const pts: Point[] = [];
    const n = 18;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      pts.push({
        x: 500 + Math.sin(t * 2) * 280,
        y: 300 + Math.sin(t) * 180,
      });
    }
    const sm = smoothPolyline(pts, 2);
    const wps = sm.map((p, i) => ({
      x: Math.round(p.x), y: Math.round(p.y),
      sector: (i < n / 3 ? 1 : i < (n * 2) / 3 ? 2 : 3) as WaypointSector,
    }));
    return {
      waypoints: wps,
      corners: [3, 6, 9, 12, 15].map((i, idx) => ({ waypointIndex: i, number: idx + 1 })),
      drsZones: [{ detectionWaypointIndex: 16, zoneStartWaypointIndex: 17, zoneEndWaypointIndex: 1, label: "DRS 1" }],
      speedTraps: [{ waypointIndex: 0, label: "Speed Trap" }],
      startWaypointIndex: 0,
      closed: true,
    };
  },
  "Tri-Oval": () => {
    const pts: Point[] = [
      { x: 500, y: 90 }, { x: 800, y: 180 }, { x: 900, y: 380 },
      { x: 700, y: 510 }, { x: 300, y: 510 }, { x: 100, y: 380 },
      { x: 200, y: 180 },
    ];
    const wps = pts.map((p, i) => ({
      x: p.x, y: p.y,
      sector: (i < 3 ? 1 : i < 5 ? 2 : 3) as WaypointSector,
    }));
    return {
      waypoints: wps,
      corners: [1, 2, 3, 5, 6].map((i, idx) => ({ waypointIndex: i, number: idx + 1 })),
      drsZones: [{ detectionWaypointIndex: 6, zoneStartWaypointIndex: 0, zoneEndWaypointIndex: 1, label: "DRS 1" }],
      speedTraps: [{ waypointIndex: 1, label: "Speed Trap" }],
      startWaypointIndex: 0,
      closed: true,
    };
  },
};
