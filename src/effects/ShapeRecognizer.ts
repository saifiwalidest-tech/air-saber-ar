import type { ShapePresetId } from '../config/appConfig';
import { dist2D, type Point2D } from '../utils/math';

export interface RecognizedShape {
  type: ShapePresetId;
  label: string;
  points: Point2D[];
}

export function generateShapePreset(
  preset: ShapePresetId,
  center: Point2D = { x: 0.5, y: 0.5 },
  radius = 0.22
): Point2D[] {
  const pts: Point2D[] = [];

  switch (preset) {
    case 'circle': {
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        pts.push({
          x: center.x + Math.cos(a) * radius * 0.78,
          y: center.y + Math.sin(a) * radius,
        });
      }
      break;
    }
    case 'square': {
      const rx = radius * 0.8;
      const ry = radius;
      const corners = [
        { x: center.x - rx, y: center.y - ry },
        { x: center.x + rx, y: center.y - ry },
        { x: center.x + rx, y: center.y + ry },
        { x: center.x - rx, y: center.y + ry },
        { x: center.x - rx, y: center.y - ry },
      ];
      return subdividePolyline(corners, 12);
    }
    case 'triangle': {
      const rx = radius * 0.9;
      const ry = radius;
      const corners = [
        { x: center.x, y: center.y - ry },
        { x: center.x + rx, y: center.y + ry * 0.85 },
        { x: center.x - rx, y: center.y + ry * 0.85 },
        { x: center.x, y: center.y - ry },
      ];
      return subdividePolyline(corners, 14);
    }
    case 'star': {
      const spikes = 5;
      const outerR = radius * 1.05;
      const innerR = radius * 0.44;
      const corners: Point2D[] = [];
      for (let i = 0; i <= spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
        corners.push({
          x: center.x + Math.cos(a) * r * 0.82,
          y: center.y + Math.sin(a) * r,
        });
      }
      return subdividePolyline(corners, 5);
    }
    case 'heart': {
      const steps = 72;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy =
          -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
        pts.push({
          x: center.x + (hx / 18) * radius * 0.85,
          y: center.y + (hy / 18) * radius,
        });
      }
      break;
    }
    case 'spiral': {
      const turns = 3;
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const a = frac * Math.PI * 2 * turns;
        const r = frac * radius * 1.1;
        pts.push({
          x: center.x + Math.cos(a) * r * 0.8,
          y: center.y + Math.sin(a) * r,
        });
      }
      break;
    }
    case 'letter_a': {
      const rx = radius * 0.72;
      const ry = radius;
      const leftFoot = { x: center.x - rx, y: center.y + ry };
      const apex = { x: center.x, y: center.y - ry };
      const rightFoot = { x: center.x + rx, y: center.y + ry };
      const barLeft = { x: center.x - rx * 0.52, y: center.y + ry * 0.15 };
      const barRight = { x: center.x + rx * 0.52, y: center.y + ry * 0.15 };
      return [
        ...subdividePolyline([leftFoot, apex, rightFoot], 10),
        ...subdividePolyline([barLeft, barRight], 8),
      ];
    }
    default:
      break;
  }

  return pts;
}

function subdividePolyline(corners: Point2D[], segmentsPerEdge: number): Point2D[] {
  const result: Point2D[] = [];
  for (let i = 0; i < corners.length - 1; i++) {
    const a = corners[i];
    const b = corners[i + 1];
    for (let s = 0; s < segmentsPerEdge; s++) {
      const t = s / segmentsPerEdge;
      result.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
    }
  }
  result.push(corners[corners.length - 1]);
  return result;
}

/**
 * Analyzes a completed freehand stroke and snaps it to a clean geometric shape
 * if it closely resembles a Circle, Triangle, Square, or Star.
 */
export function recognizeAndRefineShape(
  rawPoints: Point2D[]
): RecognizedShape | null {
  if (rawPoints.length < 16) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let sumX = 0;
  let sumY = 0;

  for (const p of rawPoints) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    sumX += p.x;
    sumY += p.y;
  }

  const width = maxX - minX;
  const height = maxY - minY;
  const diag = Math.hypot(width, height);
  if (diag < 0.09) return null; // Too small

  const startEndDist = dist2D(rawPoints[0], rawPoints[rawPoints.length - 1]);
  const isClosed = startEndDist < diag * 0.38;
  if (!isClosed) return null;

  const center = {
    x: sumX / rawPoints.length,
    y: sumY / rawPoints.length,
  };

  // Compute radial stats around centroid
  const radii = rawPoints.map((p) => dist2D(p, center));
  const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
  const variance =
    radii.reduce((acc, r) => acc + Math.pow(r - meanR, 2), 0) / radii.length;
  const stdDevRatio = Math.sqrt(variance) / Math.max(meanR, 0.001);

  // 1. Circle check: very uniform radius
  if (stdDevRatio < 0.16) {
    return {
      type: 'circle',
      label: 'Circle',
      points: generateShapePreset('circle', center, meanR),
    };
  }

  // 2. Simplify via Ramer-Douglas-Peucker to count corners
  const simplified = rdpSimplify(rawPoints, diag * 0.045);
  const corners = simplified.length - 1; // closed loop

  if (corners === 3) {
    return {
      type: 'triangle',
      label: 'Triangle',
      points: subdividePolyline(
        [simplified[0], simplified[1], simplified[2], simplified[0]],
        14
      ),
    };
  }

  if (corners === 4) {
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const rx = width / 2;
    const ry = height / 2;
    const rectCorners = [
      { x: cx - rx, y: cy - ry },
      { x: cx + rx, y: cy - ry },
      { x: cx + rx, y: cy + ry },
      { x: cx - rx, y: cy + ry },
      { x: cx - rx, y: cy - ry },
    ];
    return {
      type: 'square',
      label: 'Square',
      points: subdividePolyline(rectCorners, 12),
    };
  }

  if (corners >= 8 && corners <= 12 && stdDevRatio > 0.22) {
    return {
      type: 'star',
      label: 'Star',
      points: generateShapePreset('star', center, meanR * 1.15),
    };
  }

  return null;
}

function rdpSimplify(points: Point2D[], epsilon: number): Point2D[] {
  if (points.length < 3) return points;
  let maxDist = 0;
  let index = 0;
  const start = points[0];
  const end = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], start, end);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }

  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, index + 1), epsilon);
    const right = rdpSimplify(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }

  return [start, end];
}

function perpendicularDistance(
  p: Point2D,
  a: Point2D,
  b: Point2D
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist2D(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return dist2D(p, { x: a.x + t * dx, y: a.y + t * dy });
}
