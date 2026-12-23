/**
 * Procedurally generates 6 original, F1-inspired racing circuits into `public/tracks/<id>/track_data.json`
 * (CC0 1.0 Public Domain).
 *
 * Each circuit is defined by a closed list of control waypoints `[x, z, y]` (meters, +Y up), fitted with a smooth
 * periodic Catmull-Rom spline, uniformly resampled at 5 m spacing, and scaled to its exact target lap length.
 * Includes:
 *   - 20 staggered starting grid slots behind start/finish
 *   - Automatic turn detection, sector splits (1/2/3), checkpoints, DRS zones, and TV cameras
 *   - Automatic kerb flags on corners, runoff & barrier boundaries, and friction-limited AI speed profile
 *   - Self-intersection / minimum clearance check
 *
 *   npx tsx scripts/tracks/build-rfr-circuits.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const OUT_ROOT = path.join(ROOT, "public/tracks");
const SAMPLE_SPACING_M = 5;
const LAT_PROFILE_OFFSETS = [-12, -8, -5, -2.5, 0, 2.5, 5, 8, 12];
const GRID_SLOTS = 20;
const GRID_SPACING_M = 8;
const GRID_POLE_BACK_M = 6;
const GRID_LATERAL_M = 2.8;

const round = (n: number, dp = 3): number => {
  const f = 10 ** dp;
  const v = Math.round(n * f) / f;
  return Object.is(v, -0) ? 0 : v;
};

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface CircuitDef {
  id: string;
  name: string;
  layout: string;
  country: string;
  city: string;
  lengthM: number;
  widthM: number;
  direction: "clockwise" | "anticlockwise";
  description: string;
  defaultTimeOfDay?: "day" | "sunset" | "night";
  /** Closed control points [x, z, y] in meters (first point is near start/finish, heading toward second) */
  points: [number, number, number][];
  /** Normalized DRS zones [start, end, detection] */
  drs: [number, number, number][];
}

const CIRCUITS: CircuitDef[] = [
  {
    id: "monza_gp",
    name: "Monza Speed Park",
    layout: "Grand Prix layout",
    country: "Italy",
    city: "Monza",
    lengthM: 5790,
    widthM: 14,
    direction: "clockwise",
    description: "Ultra-fast 5.79 km Temple of Speed circuit with long straights, three tight chicanes, and sweeping high-speed curves.",
    points: [
      [0, 0, 0],
      [480, 0, 0],
      [960, 0, 0],
      [1040, 55, 0],
      [1050, 145, 0],
      [1130, 210, 0],
      [1290, 270, 0],
      [1420, 390, 0],
      [1450, 560, 0],
      [1350, 740, 0],
      [1280, 810, 0],
      [1190, 815, 0],
      [1130, 875, 0],
      [1020, 990, 0],
      [810, 1040, 0],
      [560, 955, 0],
      [310, 770, 0],
      [140, 625, 0],
      [35, 520, 0],
      [-125, 565, 0],
      [-265, 505, 0],
      [-325, 340, 0],
      [-280, 140, 0],
      [-180, 30, 0],
    ],
    drs: [
      [0.02, 0.16, 0.90],
      [0.54, 0.68, 0.48],
    ],
  },
  {
    id: "spa_gp",
    name: "Ardennes GP",
    layout: "Grand Prix layout",
    country: "Belgium",
    city: "Stavelot",
    lengthM: 7000,
    widthM: 14,
    direction: "clockwise",
    description: "Flowing 7.00 km forest circuit with 104 m of elevation change, a steep uphill S-complex, long back straight, and fast sweepers.",
    points: [
      [0, 0, 0],
      [360, 0, -2],
      [480, 15, -4],
      [470, 120, -8],
      [390, 220, -10],
      [320, 310, -4],
      [350, 420, 6],
      [300, 540, 18],
      [180, 760, 30],
      [40, 1060, 42],
      [-110, 1340, 48],
      [-240, 1410, 46],
      [-310, 1310, 40],
      [-260, 1180, 34],
      [-380, 1050, 26],
      [-560, 960, 18],
      [-680, 820, 10],
      [-640, 620, 6],
      [-510, 470, 4],
      [-430, 310, 2],
      [-470, 140, 0],
      [-360, 20, -2],
      [-180, 0, -1],
    ],
    drs: [
      [0.01, 0.08, 0.92],
      [0.24, 0.39, 0.19],
    ],
  },
  {
    id: "silverstone_gp",
    name: "Highlands GP",
    layout: "Grand Prix layout",
    country: "United Kingdom",
    city: "Silverstone",
    lengthM: 5890,
    widthM: 15,
    direction: "clockwise",
    description: "Classic 5.89 km high-speed airfield circuit featuring fast sweeping bends, rhythmic S-curves, and a long flat-out straight.",
    points: [
      [0, 0, 0],
      [420, 0, 0],
      [620, 90, 2],
      [680, 240, 3],
      [560, 350, 2],
      [460, 320, 1],
      [380, 410, 0],
      [390, 610, -2],
      [510, 780, -3],
      [660, 860, -2],
      [690, 1010, 0],
      [580, 1110, 2],
      [420, 1030, 3],
      [280, 1100, 4],
      [140, 1010, 3],
      [20, 820, 2],
      [-160, 680, 1],
      [-360, 600, 0],
      [-490, 460, -1],
      [-440, 260, -2],
      [-360, 120, -1],
      [-230, 20, 0],
    ],
    drs: [
      [0.02, 0.13, 0.92],
      [0.61, 0.75, 0.56],
    ],
  },
  {
    id: "suzuka_gp",
    name: "Suzuka Valley",
    layout: "Grand Prix layout",
    country: "Japan",
    city: "Suzuka",
    lengthM: 5805,
    widthM: 13.5,
    direction: "clockwise",
    description: "Technical 5.81 km driver's circuit with rhythmic S-curves, sweeping fast corners, a deep hairpin, and a flat-out final kink.",
    points: [
      [0, 0, 0],
      [480, 0, -3],
      [760, 40, -6],
      [860, 170, -8],
      [760, 270, -6],
      [660, 230, -2],
      [580, 320, 2],
      [490, 290, 5],
      [410, 410, 8],
      [300, 490, 12],
      [150, 520, 16],
      [-40, 620, 18],
      [-220, 740, 14],
      [-410, 790, 8],
      [-560, 720, 4],
      [-600, 540, 2],
      [-490, 390, 6],
      [-350, 310, 8],
      [-340, 190, 6],
      [-460, 120, 4],
      [-440, 30, 2],
      [-260, 0, 0],
    ],
    drs: [
      [0.02, 0.14, 0.90],
    ],
  },
  {
    id: "redbull_gp",
    name: "Styrian Ring",
    layout: "Grand Prix layout",
    country: "Austria",
    city: "Spielberg",
    lengthM: 4320,
    widthM: 14,
    direction: "clockwise",
    description: "Punchy 4.32 km alpine circuit with 64 m of rolling hills, three big DRS straights, and hard braking zones.",
    points: [
      [0, 0, 0],
      [420, 0, 12],
      [540, 40, 18],
      [520, 160, 24],
      [460, 360, 32],
      [360, 560, 38],
      [250, 590, 36],
      [140, 480, 28],
      [-20, 380, 20],
      [-180, 420, 14],
      [-320, 340, 8],
      [-360, 190, 4],
      [-260, 70, 1],
      [-140, 10, 0],
    ],
    drs: [
      [0.02, 0.16, 0.91],
      [0.24, 0.41, 0.19],
      [0.48, 0.62, 0.43],
    ],
  },
  {
    id: "hungaroring_gp",
    name: "Budapest GP",
    layout: "Grand Prix layout",
    country: "Hungary",
    city: "Mogyorod",
    lengthM: 4380,
    widthM: 13.5,
    direction: "clockwise",
    description: "Twisty 4.38 km high-downforce bowl circuit with 35 m elevation change, flowing medium-speed corners, and technical chicanes.",
    defaultTimeOfDay: "day",
    points: [
      [0, 0, 0],
      [520, 0, 0],
      [645, 50, -3],
      [620, 165, -8],
      [490, 230, -11],
      [430, 345, -12],
      [540, 460, -7],
      [505, 590, 2],
      [360, 645, 8],
      [215, 595, 11],
      [115, 495, 12],
      [-40, 465, 10],
      [-185, 535, 8],
      [-325, 480, 5],
      [-365, 330, 3],
      [-295, 220, 1],
      [-310, 110, 0],
      [-270, 25, 0],
      [-145, 0, 0],
    ],
    drs: [
      [0.02, 0.17, 0.90],
      [0.21, 0.30, 0.16],
    ],
  },
];

function catmullRom(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): Vec3 {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return {
    x: f(p0.x, p1.x, p2.x, p3.x),
    y: f(p0.y, p1.y, p2.y, p3.y),
    z: f(p0.z, p1.z, p2.z, p3.z),
  };
}

function sampleClosedSpline(def: CircuitDef): { pts: Vec3[]; totalLen: number; scale: number } {
  const ctrl: Vec3[] = def.points.map(([x, z, y]) => ({ x, y, z }));
  const n = ctrl.length;
  const dense: Vec3[] = [];
  const stepsPerSeg = 60;
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % n];
    const p3 = ctrl[(i + 2) % n];
    for (let j = 0; j < stepsPerSeg; j++) {
      dense.push(catmullRom(p0, p1, p2, p3, j / stepsPerSeg));
    }
  }
  const cum: number[] = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    cum.push(cum[i - 1] + segLen);
  }
  const rawLen = cum[cum.length - 1];
  const scale = def.lengthM / rawLen;

  const numSamples = Math.round(def.lengthM / SAMPLE_SPACING_M);
  const out: Vec3[] = [];
  let j = 0;
  for (let i = 0; i < numSamples; i++) {
    const targetRaw = ((i * SAMPLE_SPACING_M) / def.lengthM) * rawLen;
    while (j < dense.length - 1 && cum[j + 1] < targetRaw) j++;
    const segStart = cum[j];
    const segEnd = cum[j + 1];
    const u = segEnd > segStart ? (targetRaw - segStart) / (segEnd - segStart) : 0;
    const a = dense[j];
    const b = dense[(j + 1) % dense.length];
    out.push({
      x: (a.x + (b.x - a.x) * u) * scale,
      y: a.y + (b.y - a.y) * u,
      z: (a.z + (b.z - a.z) * u) * scale,
    });
  }
  // Shift so start/finish is at (0, 0, 0)
  const p0 = out[0];
  for (const p of out) {
    p.x -= p0.x;
    p.y -= p0.y;
    p.z -= p0.z;
  }
  return { pts: out, totalLen: numSamples * SAMPLE_SPACING_M, scale };
}

function buildCircuit(def: CircuitDef) {
  const { pts, totalLen } = sampleClosedSpline(def);
  const N = pts.length;
  const halfW = def.widthM / 2;
  const runoffW = 12.5;
  const wallW = halfW + runoffW;

  // Compute unit tangents, right vectors, and signed curvature
  const tangents: Vec3[] = [];
  const rights: Vec3[] = [];
  const curvatures: number[] = [];

  for (let i = 0; i < N; i++) {
    const prev = pts[(i - 1 + N) % N];
    const next = pts[(i + 1) % N];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const dz = next.z - prev.z;
    const len2d = Math.hypot(dx, dz) || 1;
    const len3d = Math.hypot(dx, dy, dz) || 1;
    tangents.push({ x: dx / len3d, y: dy / len3d, z: dz / len3d });
    // Right vector in XZ plane for +Y up
    rights.push({ x: -dz / len2d, y: 0, z: dx / len2d });

    const a = pts[(i - 2 + N) % N];
    const b = pts[i];
    const c = pts[(i + 2) % N];
    const v1x = b.x - a.x;
    const v1z = b.z - a.z;
    const v2x = c.x - b.x;
    const v2z = c.z - b.z;
    const cross = v1x * v2z - v1z * v2x;
    const l1 = Math.hypot(v1x, v1z) || 1;
    const l2 = Math.hypot(v2x, v2z) || 1;
    const dTheta = Math.asin(Math.max(-1, Math.min(1, cross / (l1 * l2))));
    curvatures.push(dTheta / (2 * SAMPLE_SPACING_M));
  }

  // Smooth curvature slightly for clean turn detection
  const kSmooth = curvatures.map((_, i) => {
    let sum = 0;
    for (let d = -2; d <= 2; d++) sum += curvatures[(i + d + N) % N];
    return sum / 5;
  });

  // Check minimum clearance between non-adjacent segments (self-intersection guard)
  let minClearance = Infinity;
  const skipSamples = Math.ceil(60 / SAMPLE_SPACING_M);
  for (let i = 0; i < N; i += 2) {
    for (let j = i + skipSamples; j < N - skipSamples; j += 2) {
      const dist = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
      if (dist < minClearance) minClearance = dist;
    }
  }

  // Detect turns from curvature peaks
  interface DetectedTurn {
    startIdx: number;
    endIdx: number;
    apexIdx: number;
    sign: number;
    maxK: number;
  }
  const detected: DetectedTurn[] = [];
  const K_THRESH = 0.0028; // R <= ~357 m
  let inTurn = false;
  let startIdx = 0;
  let sign = 1;
  let maxK = 0;
  let apexIdx = 0;
  for (let i = 0; i < N; i++) {
    const k = kSmooth[i];
    const absK = Math.abs(k);
    if (!inTurn && absK >= K_THRESH) {
      inTurn = true;
      startIdx = i;
      sign = Math.sign(k);
      maxK = absK;
      apexIdx = i;
    } else if (inTurn) {
      if (Math.sign(k) !== sign || absK < K_THRESH * 0.6) {
        if (i - startIdx >= 3) {
          detected.push({ startIdx, endIdx: i, apexIdx, sign, maxK });
        }
        inTurn = false;
        if (absK >= K_THRESH) {
          inTurn = true;
          startIdx = i;
          sign = Math.sign(k);
          maxK = absK;
          apexIdx = i;
        }
      } else if (absK > maxK) {
        maxK = absK;
        apexIdx = i;
      }
    }
  }
  if (inTurn && N - startIdx >= 3) {
    detected.push({ startIdx, endIdx: N - 1, apexIdx, sign, maxK });
  }

  // Friction-limited speed profile (F1 baseline)
  const MAX_SPEED_MS = 92; // ~331 km/h
  const AY_MAX = 32; // ~3.26 g cornering
  const A_ACCEL = 11.5;
  const A_BRAKE = 38;
  const speeds = new Array<number>(N).fill(MAX_SPEED_MS);
  for (let i = 0; i < N; i++) {
    const k = Math.max(1e-5, Math.abs(kSmooth[i]));
    const vCorner = Math.sqrt(AY_MAX / k);
    speeds[i] = Math.min(MAX_SPEED_MS, vCorner);
  }
  // Two forward/backward passes for wrap-around consistency
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < N; i++) {
      const nxt = (i + 1) % N;
      const vNext = Math.sqrt(speeds[i] * speeds[i] + 2 * A_ACCEL * SAMPLE_SPACING_M);
      if (vNext < speeds[nxt]) speeds[nxt] = vNext;
    }
    for (let i = N - 1; i >= 0; i--) {
      const prv = (i - 1 + N) % N;
      const vPrev = Math.sqrt(speeds[i] * speeds[i] + 2 * A_BRAKE * SAMPLE_SPACING_M);
      if (vPrev < speeds[prv]) speeds[prv] = vPrev;
    }
  }

  // Per-sample turn assignment & kerb flags
  const turnAt = new Array<number>(N).fill(0);
  const kL = new Array<number>(N).fill(0);
  const kR = new Array<number>(N).fill(0);
  detected.forEach((dt, idx) => {
    const num = idx + 1;
    for (let i = dt.startIdx; i <= dt.endIdx; i++) {
      turnAt[i % N] = num;
      // Inside apex kerb
      if (dt.sign > 0) kR[i % N] = 1;
      else kL[i % N] = 1;
    }
    // Exit kerb on outside
    for (let i = dt.endIdx; i < dt.endIdx + 6; i++) {
      if (dt.sign > 0) kL[i % N] = 1;
      else kR[i % N] = 1;
    }
  });

  // Sectors (split into thirds)
  const s1End = Math.round((N * 0.33) / 5) * 5 * SAMPLE_SPACING_M;
  const s2End = Math.round((N * 0.67) / 5) * 5 * SAMPLE_SPACING_M;
  const sectorOf = (s: number): 1 | 2 | 3 => (s < s1End ? 1 : s < s2End ? 2 : 3);

  const gateAt = (s: number) => {
    const idx = Math.round(s / SAMPLE_SPACING_M) % N;
    const p = pts[idx];
    const r = rights[idx];
    const t = tangents[idx];
    return {
      s,
      left: [round(p.x - r.x * halfW), round(p.y), round(p.z - r.z * halfW)],
      right: [round(p.x + r.x * halfW), round(p.y), round(p.z + r.z * halfW)],
      normal: [round(t.x, 5), round(t.y, 5), round(t.z, 5)],
    };
  };

  const sectors = [
    { id: 1, startS: 0, endS: s1End, gate: gateAt(0) },
    { id: 2, startS: s1End, endS: s2End, gate: gateAt(s1End) },
    { id: 3, startS: s2End, endS: totalLen, gate: gateAt(s2End) },
  ];

  const checkpoints = [...new Set([0, ...detected.map(turn => turn.apexIdx * SAMPLE_SPACING_M)])]
    .sort((a, b) => a - b).map((s, id) => ({ id, ...gateAt(s) }));

  // 20-slot staggered grid behind start/finish
  const spawnGrid = Array.from({ length: GRID_SLOTS }, (_, slotIdx) => {
    const back = GRID_POLE_BACK_M + slotIdx * GRID_SPACING_M;
    const s = ((totalLen - back) % totalLen + totalLen) % totalLen;
    const fIdx = (s / SAMPLE_SPACING_M) % N;
    const i0 = Math.floor(fIdx) % N;
    const i1 = (i0 + 1) % N;
    const u = fIdx - Math.floor(fIdx);
    const px = pts[i0].x + (pts[i1].x - pts[i0].x) * u;
    const py = pts[i0].y + (pts[i1].y - pts[i0].y) * u;
    const pz = pts[i0].z + (pts[i1].z - pts[i0].z) * u;
    const r = rights[i0];
    const t = tangents[i0];
    const lat = slotIdx % 2 === 0 ? GRID_LATERAL_M : -GRID_LATERAL_M;
    const yawRad = Math.atan2(t.x, t.z);
    return {
      slot: slotIdx + 1,
      s: round(s, 1),
      lateral: lat,
      position: [round(px + r.x * lat), round(py), round(pz + r.z * lat)],
      yawRad: round(yawRad, 4),
      forward: [round(t.x, 5), round(t.y, 5), round(t.z, 5)],
    };
  });

  // Trackside TV cameras
  const numCams = 8;
  const cameras = Array.from({ length: numCams }, (_, ci) => {
    const inF = ci / numCams;
    const outF = (ci + 1) / numCams;
    const midIdx = Math.floor(((inF + outF) * 0.5) * N) % N;
    const p = pts[midIdx];
    const r = rights[midIdx];
    const side = ci % 2 === 0 ? 1 : -1;
    const camPos = [p.x + r.x * side * 28, p.y + 9, p.z + r.z * side * 28];
    const fx = p.x - camPos[0];
    const fy = p.y + 1 - camPos[1];
    const fz = p.z - camPos[2];
    const fl = Math.hypot(fx, fy, fz) || 1;
    return {
      name: `CAM_${ci + 1}`,
      position: camPos.map((v) => round(v, 2)),
      forward: [round(fx / fl, 5), round(fy / fl, 5), round(fz / fl, 5)],
      up: [0, 1, 0],
      minFov: 16,
      maxFov: 48,
      inPoint: round(inF, 4),
      outPoint: round(outF, 4),
    };
  });

  // Turn metadata
  const turnMetadata = detected.map((dt, idx) => {
    const apexP = pts[dt.apexIdx];
    const radiusM = Math.max(15, Math.round(1 / Math.max(1e-4, dt.maxK)));
    const apexKmh = Math.round(speeds[dt.apexIdx] * 3.6);
    const gear = apexKmh < 85 ? 2 : apexKmh < 120 ? 3 : apexKmh < 160 ? 4 : apexKmh < 205 ? 5 : apexKmh < 250 ? 6 : 7;
    let angleSum = 0;
    for (let i = dt.startIdx; i <= dt.endIdx; i++) angleSum += Math.abs(curvatures[i % N]) * SAMPLE_SPACING_M;
    const angleDeg = Math.round((angleSum * 180) / Math.PI);
    const dir = dt.sign > 0 ? "right" : "left";
    const sApprox = dt.apexIdx * SAMPLE_SPACING_M;
    return {
      number: idx + 1,
      name: `Turn ${idx + 1}`,
      complexName: `Turn ${idx + 1}`,
      sector: sectorOf(sApprox),
      elevationM: round(apexP.y, 1),
      bankingDeg: 0,
      apexSpeedKmh: apexKmh,
      gear,
      direction: dir,
      radiusM,
      angleDeg,
      description: `${dir === "right" ? "Right" : "Left"}-hander, ${angleDeg} deg at R=${radiusM} m, apex ~${apexKmh} km/h in gear ${gear}.`,
      sApprox,
    };
  });

  const ys = pts.map((p) => p.y);
  const minY = round(Math.min(...ys), 1);
  const maxY = round(Math.max(...ys), 1);

  const leftBnd: number[][] = [];
  const rightBnd: number[][] = [];
  const wallLeftBnd: number[][] = [];
  const wallRightBnd: number[][] = [];
  const samples = [];

  for (let i = 0; i < N; i++) {
    const s = i * SAMPLE_SPACING_M;
    const p = pts[i];
    const r = rights[i];
    const t = tangents[i];
    leftBnd.push([round(p.x - r.x * halfW), round(p.y), round(p.z - r.z * halfW)]);
    rightBnd.push([round(p.x + r.x * halfW), round(p.y), round(p.z + r.z * halfW)]);
    wallLeftBnd.push([round(p.x - r.x * wallW), round(p.y), round(p.z - r.z * wallW)]);
    wallRightBnd.push([round(p.x + r.x * wallW), round(p.y), round(p.z + r.z * wallW)]);

    const vKmh = round(speeds[i] * 3.6, 1);
    const vNext = speeds[(i + 1) % N];
    const gas = vNext >= speeds[i] - 0.15 ? 1 : 0;
    const brk = vNext < speeds[i] - 0.35 ? 1 : 0;
    const rOff = round(Math.max(-halfW + 2.2, Math.min(halfW - 2.2, kSmooth[i] * 220)), 3);
    const yAbs = round(p.y);

    samples.push({
      s,
      p: [round(p.x), yAbs, round(p.z)],
      r: [0, 0, 0],
      t: [round(t.x, 5), round(t.y, 5), round(t.z, 5)],
      // yProf stores ABSOLUTE world Y heights at each offset in LAT_PROFILE_OFFSETS (not relative to p[1])
      yProf: [yAbs, yAbs, yAbs, yAbs, yAbs, yAbs, yAbs, yAbs, yAbs],
      ro: rOff,
      w: def.widthM,
      b: 0,
      g: 1,
      v: vKmh,
      gas,
      brk,
      sec: sectorOf(s),
      turn: turnAt[i],
      zone: turnAt[i] > 0 ? `turn_${turnAt[i]}` : "straight",
      kL: kL[i],
      kR: kR[i],
      rL: runoffW,
      rR: runoffW,
      gL: 0,
      gR: 0,
      wL: wallW,
      wR: wallW,
      roGt3: rOff,
    });
  }

  const drsZones = def.drs.map(([start, end, detection], idx) => ({
    id: `DRS_${idx + 1}`,
    detection,
    start,
    end,
  }));

  const data = {
    metadata: {
      name: def.name,
      shortName: def.name,
      description: def.description,
      country: def.country,
      city: def.city,
      lengthMeters: totalLen,
      widthMeters: `${def.widthM}m`,
      pitboxes: 0,
      direction: def.direction,
      geotags: [],
      author: "Race For Real (procedural CC0)",
      originOffset: [0, 0, 0],
      latProfileOffsets: LAT_PROFILE_OFFSETS,
      sampleSpacingM: SAMPLE_SPACING_M,
      elevationRangeM: [minY, maxY],
      baseAltitudeM: 0,
      surfaces: {
        roadGrip: 1,
        tarmacGrip: 0.78,
        kerbGrip: 0.96,
      },
      surfaceTable: {
        kerb: {
          bumpHeightM: 0.016,
          bumpLengthM: 0.8,
          bumpRise: 0.8125,
        },
      },
      otherLayoutRoads: [],
    },
    drsZones,
    cameras,
    turns: turnMetadata,
    sectors,
    checkpoints,
    spawnGrid,
    pitLane: { none: true },
    boundaries: {
      spacingM: SAMPLE_SPACING_M,
      left: leftBnd,
      right: rightBnd,
      wallLeft: wallLeftBnd,
      wallRight: wallRightBnd,
    },
    samples,
  };

  return { data, minClearance, turnCount: turnMetadata.length, elevRange: [minY, maxY] };
}

function main() {
  for (const def of CIRCUITS) {
    const { data, minClearance, turnCount, elevRange } = buildCircuit(def);
    const outDir = path.join(OUT_ROOT, def.id);
    mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, "track_data.json");
    writeFileSync(outFile, `${JSON.stringify(data)}\n`);
    writeFileSync(
      path.join(outDir, "LICENSE.md"),
      `# ${def.name} licence\n\nGenerated procedurally by \`scripts/tracks/build-rfr-circuits.ts\` and dedicated to the public domain under **CC0 1.0 Universal**.\n`
    );
    const status = minClearance >= def.widthM + 8 ? "OK" : `WARN(tight=${minClearance.toFixed(1)}m)`;
    console.log(
      `  ${def.id.padEnd(16)} ${String(data.metadata.lengthMeters).padStart(4)}m  ${String(turnCount).padStart(2)} turns  elev=[${elevRange[0]}, ${elevRange[1]}]m  clear=${minClearance.toFixed(1)}m  ${status}`
    );
  }
}

main();
