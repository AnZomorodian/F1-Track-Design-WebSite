import React, { useMemo } from "react";
import type { TrackData } from "@workspace/api-client-react";
import { catmullRom2bezier, getPerpendicularVector } from "@/lib/svg-utils";

interface TrackMapProps {
  track: TrackData;
  interactive?: boolean;
  className?: string;
  onWaypointClick?: (index: number) => void;
  selectedWaypoint?: number | null;
  highlightedWaypoint?: number | null;
  /** When true, render only the inner SVG content (caller provides <svg>). */
  noWrapper?: boolean;
}

const SECTOR_COLORS: Record<number, string> = {
  1: "#ff0033", // Red
  2: "#00d4ff", // Cyan
  3: "#ffd400", // Yellow
};

export function TrackMap({
  track,
  interactive = false,
  className = "",
  onWaypointClick,
  selectedWaypoint,
  highlightedWaypoint,
  noWrapper = false,
}: TrackMapProps) {
  const { waypoints, closed, corners, startWaypointIndex, drsZones, speedTraps } = track;

  const segments = useMemo(() => catmullRom2bezier(waypoints, closed), [waypoints, closed]);

  const wrap = (children: React.ReactNode) => {
    if (noWrapper) return <>{children}</>;
    return (
      <svg
        viewBox="0 0 1000 600"
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full ${className}`}
      >
        {children}
      </svg>
    );
  };

  if (waypoints.length === 0) {
    return wrap(
      <>
        {interactive && (
          <>
            <defs>
              <pattern id="grid-empty" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.08)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-empty)" />
            <text
              x="500"
              y="290"
              textAnchor="middle"
              fill="rgba(255,255,255,0.3)"
              className="font-mono text-sm uppercase tracking-[0.3em]"
            >
              Empty Circuit
            </text>
            <text
              x="500"
              y="320"
              textAnchor="middle"
              fill="rgba(255,255,255,0.4)"
              className="font-mono text-xs"
            >
              Click "Auto-Generate" or pick a template to start
            </text>
          </>
        )}
      </>,
    );
  }

  // Build a single full path for outer/asphalt look (used as the wide dark base)
  const fullPathD = segments
    .map((seg, i) => {
      const cmd =
        i === 0 ? `M ${seg.start.x} ${seg.start.y}` : "";
      return `${cmd} C ${seg.cp1.x} ${seg.cp1.y}, ${seg.cp2.x} ${seg.cp2.y}, ${seg.end.x} ${seg.end.y}`;
    })
    .join(" ");

  // Sector-colored segments
  const paths = segments.map((seg, i) => {
    const wpIndex = i % waypoints.length;
    const sector = waypoints[wpIndex].sector;
    const color = SECTOR_COLORS[sector] || "#ffffff";
    const d = `M ${seg.start.x} ${seg.start.y} C ${seg.cp1.x} ${seg.cp1.y}, ${seg.cp2.x} ${seg.cp2.y}, ${seg.end.x} ${seg.end.y}`;

    return (
      <path
        key={`seg-${i}`}
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-all duration-300"
      />
    );
  });

  return wrap(
    <>
      {/* Defs */}
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.1)" />
        </pattern>
        <pattern id="grid-major" width="200" height="200" patternUnits="userSpaceOnUse">
          <rect width="200" height="200" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
        </pattern>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {interactive && (
        <>
          <rect width="100%" height="100%" fill="url(#grid)" />
          <rect width="100%" height="100%" fill="url(#grid-major)" />
        </>
      )}

      {/* Asphalt base under track */}
      {fullPathD && (
        <path
          d={fullPathD}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="22"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* DRS Zones overlay */}
      {drsZones?.map((drs, idx) => {
        const pathData: string[] = [];
        const startSeg = drs.zoneStartWaypointIndex;
        const endSeg = drs.zoneEndWaypointIndex;
        if (startSeg !== -1 && endSeg !== -1) {
          // Walk forward through segments (handle wraparound for closed tracks)
          let i = startSeg;
          let safety = 0;
          while (safety < segments.length) {
            const seg = segments[i % segments.length];
            if (seg) {
              pathData.push(
                `M ${seg.start.x} ${seg.start.y} C ${seg.cp1.x} ${seg.cp1.y}, ${seg.cp2.x} ${seg.cp2.y}, ${seg.end.x} ${seg.end.y}`,
              );
            }
            if (i % segments.length === endSeg) break;
            i++;
            safety++;
          }
        }

        const detWp = waypoints[drs.detectionWaypointIndex];

        return (
          <g key={`drs-${idx}`}>
            {pathData.length > 0 && (
              <path
                d={pathData.join(" ")}
                fill="none"
                stroke="#10ff5b"
                strokeWidth="18"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.35"
              />
            )}
            {detWp && (
              <g transform={`translate(${detWp.x}, ${detWp.y})`}>
                <circle cx="0" cy="0" r="6" fill="#10ff5b" />
                <rect x="10" y="-9" width="56" height="18" fill="#10ff5b" rx="3" opacity="0.9" />
                <text x="38" y="4" textAnchor="middle" fill="#000" className="font-mono text-[10px] font-bold">
                  DRS
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Track Paths */}
      <g>{paths}</g>

      {/* Start/Finish Line — checkered */}
      {startWaypointIndex !== -1 && waypoints[startWaypointIndex] && (() => {
        const wp = waypoints[startWaypointIndex];
        const nextWp = waypoints[(startWaypointIndex + 1) % waypoints.length] || waypoints[startWaypointIndex - 1];
        if (!nextWp) return null;

        const perp = getPerpendicularVector(wp, nextWp, 18);
        // Build small checkered rectangles along the perpendicular line
        const stripes = [];
        const N = 6;
        for (let i = -N; i < N; i++) {
          const t = i / N;
          const cx = wp.x + perp.x * t;
          const cy = wp.y + perp.y * t;
          stripes.push(
            <rect
              key={`stripe-${i}`}
              x={cx - 3}
              y={cy - 3}
              width={6}
              height={6}
              fill={i % 2 === 0 ? "#fff" : "#000"}
            />,
          );
        }
        return <g>{stripes}</g>;
      })()}

      {/* Speed Traps */}
      {speedTraps?.map((st, idx) => {
        const wp = waypoints[st.waypointIndex];
        if (!wp) return null;
        return (
          <g key={`st-${idx}`} transform={`translate(${wp.x}, ${wp.y})`}>
            <circle cx="0" cy="0" r="5" fill="#ff2a6d" />
            <rect x="8" y="-9" width="78" height="18" fill="#ff2a6d" rx="3" opacity="0.9" />
            <text x="47" y="4" textAnchor="middle" fill="#fff" className="font-mono text-[9px] font-bold">
              SPEED TRAP
            </text>
          </g>
        );
      })}

      {/* Corners */}
      {corners.map((c) => {
        const wp = waypoints[c.waypointIndex];
        if (!wp) return null;

        const prevWp = waypoints[(c.waypointIndex - 1 + waypoints.length) % waypoints.length];
        const nextWp = waypoints[(c.waypointIndex + 1) % waypoints.length];

        let perp = { x: 0, y: 28 };
        if (prevWp && nextWp) {
          const dx = nextWp.x - prevWp.x;
          const dy = nextWp.y - prevWp.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          if (len > 0) {
            perp = { x: (-dy / len) * 28, y: (dx / len) * 28 };
          }
        }

        return (
          <g
            key={`corner-${c.waypointIndex}`}
            transform={`translate(${wp.x + perp.x}, ${wp.y + perp.y})`}
          >
            <circle cx="0" cy="0" r="13" fill="#000" stroke="#fff" strokeWidth="2" />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fill="#fff"
              className="font-mono text-[11px] font-bold"
            >
              {c.number}
            </text>
          </g>
        );
      })}

      {/* Waypoints for interactive mode */}
      {interactive &&
        waypoints.map((wp, i) => {
          const isSelected = selectedWaypoint === i;
          const isHighlighted = highlightedWaypoint === i;
          const r = isSelected ? 9 : isHighlighted ? 8 : 5;
          const fill = isSelected
            ? "var(--color-secondary)"
            : isHighlighted
              ? "#10ff5b"
              : "#fff";
          return (
            <g key={`wp-${i}`}>
              {isSelected && (
                <circle
                  cx={wp.x}
                  cy={wp.y}
                  r={16}
                  fill="none"
                  stroke="var(--color-secondary)"
                  strokeWidth="1.5"
                  strokeOpacity="0.6"
                  strokeDasharray="3 3"
                />
              )}
              <circle
                cx={wp.x}
                cy={wp.y}
                r={r}
                fill={fill}
                stroke="#000"
                strokeWidth="2"
                className="cursor-pointer hover:fill-primary transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onWaypointClick) onWaypointClick(i);
                }}
              />
            </g>
          );
        })}
    </>,
  );
}
