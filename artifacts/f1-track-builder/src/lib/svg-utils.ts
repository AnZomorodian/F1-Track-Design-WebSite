// Catmull-Rom to Bezier conversion for smooth SVG paths
export interface Point {
  x: number;
  y: number;
}

export function catmullRom2bezier(points: Point[], closed: boolean = false) {
  if (points.length < 2) return [];

  const result = [];
  const p = [...points];

  if (closed) {
    p.unshift(points[points.length - 1]);
    p.unshift(points[points.length - 2]);
    p.push(points[0]);
    p.push(points[1]);
  } else {
    p.unshift(points[0]);
    p.push(points[points.length - 1]);
  }

  for (let i = 1; i < p.length - 2; i++) {
    const p0 = p[i - 1];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;

    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    result.push({
      start: p1,
      cp1: { x: cp1x, y: cp1y },
      cp2: { x: cp2x, y: cp2y },
      end: p2,
    });
  }

  return result;
}

export function getPerpendicularVector(p1: Point, p2: Point, length: number = 1) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return { x: 0, y: length };
  return {
    x: (-dy / dist) * length,
    y: (dx / dist) * length,
  };
}