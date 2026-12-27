// Local mesh survey. Index ranges refer to the original 5 m traces, never to a regenerated file.
// The grid paint and the start lights fix both the origin and the direction of travel.
import fs from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { Matrix4, Vector3 } from "three";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const routes = {
  dubai: [
    35,
    -1,
    [
      [0, 443],
      [788, 1416],
    ],
  ],
  leipzig: [
    1088,
    1,
    [
      [0, 337],
      [710, 871],
      [890, 983],
      [1088, 1187],
    ],
  ],
  melbourne: [
    598,
    1,
    [
      [0, 23],
      [96, 120],
      [179, 202],
      [223, 268],
      [368, 378],
      [478, 774],
      [814, 882],
    ],
  ],
  monaco: [369, -1, [[0, 658]]],
  suzuka: [
    974,
    -1,
    [
      [0, 1095],
      [1119, 1150],
    ],
  ],
  catalunya: [29, -1, [[0, 933]]],
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const round = (x) => Math.round(x * 1e4) / 1e4;
const xyz = (p) => p.toArray().map(round);
const norm = (v) => new Vector3(-v.z, 0, v.x).normalize();
const at = (a, i) => a[((i % a.length) + a.length) % a.length];
const tangent = (ps, i) =>
  at(ps, i + 1)
    .clone()
    .sub(at(ps, i - 1))
    .normalize();
function smooth(ps, n) {
  for (let i = 0; i < n; i++)
    ps = ps.map((p, k) =>
      p
        .clone()
        .multiplyScalar(0.5)
        .addScaledVector(at(ps, k - 1), 0.25)
        .addScaledVector(at(ps, k + 1), 0.25),
    );
  return ps;
}
function resample(points, spacing = 2) {
  let length = 0;
  const ends = points.map(
    (p, i) => (length += p.distanceTo(at(points, i + 1))),
  );
  let k = 0;
  const ps = Array.from({ length: Math.round(length / spacing) }, (_, i) => {
    const s = (i * length) / Math.round(length / spacing);
    while (ends[k] < s) k++;
    const start = ends[k - 1] ?? 0;
    return points[k]
      .clone()
      .lerp(at(points, k + 1), (s - start) / (ends[k] - start));
  });
  return { length, ps };
}
// Broad phase in XZ. Intersect a transverse vertical plane with triangles in the local elevation band.
// Keeping Y in this test separates the two decks at Suzuka.
function survey(doc, surveyBank, surveyCatalunya) {
  const buckets = new Map(),
    cell = (x) => Math.floor(x / 32);
  for (const node of doc.getRoot().listNodes()) {
    const name = node.getName();
    // Catalunya track_* includes a parallel access lane. The GP surface uses road_* nodes.
    const kind =
      /^gnd(?!_catalunya_track_).*road_common|^gnd_base_roads.*(road_unique|asphalt-_)|^gnd_track_.*road-_/i.test(
        name,
      )
        ? "road"
        : /^gnd.*(ripple|kerb|curb)/i.test(name)
          ? "kerb"
          : /^fence.*(armco|wall|barrier|concrete|guardrail|tyre|rail)/i.test(
                name,
              )
            ? "wall"
            : /^gnd.*(grass|asphalt|gravel|ground|road-|road_common|sand)/i.test(
                  name,
                )
              ? "ground"
              : null;
    if (!kind || !node.getMesh()) continue;
    const m = new Matrix4().fromArray(node.getWorldMatrix());
    for (const prim of node.getMesh().listPrimitives()) {
      const a = prim.getAttribute("POSITION"),
        idx = prim.getIndices().getArray();
      const pts = Array.from({ length: a.getCount() }, (_, i) =>
        new Vector3(...a.getElement(i, [])).applyMatrix4(m),
      );
      for (let i = 0; i < idx.length; i += 3) {
        const tri = [pts[idx[i]], pts[idx[i + 1]], pts[idx[i + 2]]];
        const xs = tri.map((v) => cell(v.x)),
          zs = tri.map((v) => cell(v.z));
        const item = { kind, tri };
        for (let x = Math.min(...xs); x <= Math.max(...xs); x++)
          for (let z = Math.min(...zs); z <= Math.max(...zs); z++) {
            const key = x * 10000 + z;
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key).push(item);
          }
      }
    }
  }
  return (p, t) => {
    const r = norm(t),
      data = { road: [], wall: [], kerb: [], ground: [] };
    const nearby = new Set();
    for (let x = cell(p.x - 32); x <= cell(p.x + 32); x++)
      for (let z = cell(p.z - 32); z <= cell(p.z + 32); z++)
        for (const tri of buckets.get(x * 10000 + z) ?? []) nearby.add(tri);
    for (const { kind, tri } of nearby) {
      const ds = tri.map((q) => (q.x - p.x) * t.x + (q.z - p.z) * t.z);
      if (Math.max(...ds) < 0 || Math.min(...ds) >= 0) continue;
      const hits = [];
      for (let i = 0; i < 3; i++) {
        const k = (i + 1) % 3;
        if (ds[i] < 0 === ds[k] < 0) continue;
        const q = tri[i].clone().lerp(tri[k], ds[i] / (ds[i] - ds[k]));
        hits.push({ x: (q.x - p.x) * r.x + (q.z - p.z) * r.z, y: q.y });
      }
      const [a, b] = hits.sort((a, b) => a.x - b.x);
      if (
        a.x > 32 ||
        b.x < -32 ||
        Math.min(a.y, b.y) > p.y + 2 ||
        Math.max(a.y, b.y) < p.y - 2
      )
        continue;
      data[kind].push({
        a: a.x,
        b: b.x,
        y: (x) => a.y + (b.y - a.y) * clamp((x - a.x) / (b.x - a.x || 1), 0, 1),
      });
    }
    let left = 0,
      right = 0;
    const segments = data.road.sort((a, b) => a.a - b.a);
    if (segments.length && !segments.some((s) => s.a <= 0 && s.b >= 0)) {
      const nearest = segments
        .flatMap((s) => [s.a, s.b])
        .sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      if (Math.abs(nearest) < (surveyCatalunya ? 10 : 7))
        left = right = nearest;
    }
    for (let pass = 0; pass < 2; pass++)
      for (const s of pass ? [...segments].reverse() : segments) {
        if (s.a <= right + 0.3 && s.b >= left - 0.3) {
          left = Math.min(left, s.a);
          right = Math.max(right, s.b);
        }
      }
    const walls = [-1, 1].map((sign) =>
      Math.min(
        32,
        ...data.wall.flatMap((s) => {
          const d = sign === 1 ? s.a : -s.b;
          return d > 2 &&
            Math.min(s.y(s.a), s.y(s.b)) < p.y + 1.25 &&
            Math.max(s.y(s.a), s.y(s.b)) > p.y - 0.4
            ? [d]
            : [];
        }),
      ),
    );
    left = Math.max(left, -walls[0]);
    right = Math.min(right, walls[1]);
    const height = (x, near = p.y) => {
      for (const list of [segments, data.kerb, data.ground]) {
        const s = list.find(
          (s) =>
            s.a <= x + 0.002 &&
            s.b >= x - 0.002 &&
            Math.abs(s.y(x) - near) <
              (surveyBank ? Math.max(1.6, 0.27 * Math.abs(x)) : 1.6),
        );
        if (s) return s.y(x);
      }
    };
    return {
      left,
      right,
      walls,
      height,
      kerbs: data.kerb,
      covered: segments.some((s) => s.a <= 0 && s.b >= 0),
    };
  };
}
const backup = "artifacts/rfr-originals";
fs.mkdirSync(backup, { recursive: true });
for (const [id, [start, dir, ranges]] of Object.entries(routes)) {
  const base = "public/tracks/" + id + "_rr3/";
  if (!fs.existsSync(base)) continue;
  const file = base + "track_data.json",
    orig = backup + "/" + id + ".json";
  if (!fs.existsSync(orig)) fs.copyFileSync(file, orig);
  const j = JSON.parse(fs.readFileSync(orig));
  const query = survey(
    await io.read(base + "track.glb"),
    id === "dubai",
    id === "catalunya",
  );
  let trace = j.samples.flatMap((s, i) =>
    ranges.some(([a, b]) => a <= i && i <= b) ? [i] : [],
  );
  const origin = trace.indexOf(start);
  let nodes = trace.map(
    (_, i) => new Vector3(...j.samples[at(trace, origin + dir * i)].p),
  );
  // Follow the chicane instead of crossing its grass island.
  if (id === "suzuka") {
    const k = trace.length - 121;
    nodes.splice(
      k,
      0,
      ...[
        [195, 2.4, -14],
        [218, 2.2, -9],
        [231, 2, -3],
        [241, 1.9, 3],
        [242, 1.7, 10],
        [237, 1.4, 22],
        [235, 1, 29],
        [242, 0.7, 36],
        [253, 0.3, 39],
      ].map((p) => new Vector3(...p)),
    );
  }
  if (id === "leipzig") {
    nodes.push(new Vector3(26, 1.4, 605), new Vector3(16, 1.3, 520));
  }
  let { ps } = resample(smooth(nodes, 2));
  const passes = id === "catalunya" ? 10 : 4;
  for (let pass = 0; pass < passes; pass++) {
    const moved = ps.map((p, i) => {
      const t = tangent(ps, i),
        q = query(p, t);
      const width = q.right - q.left;
      const delta =
        width > 4 && width < 19
          ? clamp((q.left + q.right) * 0.5, -1.6, 1.6)
          : 0;
      const next = p.clone().addScaledVector(norm(t), delta * 0.8);
      next.y = q.height(delta * 0.8) ?? p.y;
      return next;
    });
    ps = smooth(moved, 4);
  }
  // Sample the short tramway and kerb transitions at twice the usual density.
  const density = id === "melbourne" ? 2 : 1;
  const sampled = resample(ps, 2 / density);
  ps = sampled.ps;
  const length = round(sampled.length),
    step = length / ps.length;
  const sections = ps.map((p, i) => query(p, tangent(ps, i)));
  const bad = [];
  ps.forEach((p, i) => {
    if (!sections[i].covered) bad.push(i);
    p.y = sections[i].height(0) ?? p.y;
  });
  // Reject isolated spikes on seams without flattening the long grades.
  for (let pass = 0; pass < (density === 2 ? 1 : 3); pass++) {
    const ys = ps.map((p, i) => {
      const avg = (at(ps, i - 1).y + at(ps, i + 1).y) / 2;
      const tolerance = density === 2 ? 0.065 : 0.035;
      return avg + clamp(p.y - avg, -tolerance, tolerance);
    });
    ps.forEach((p, i) => (p.y = ys[i]));
  }
  const ts = ps.map((_, i) => tangent(ps, i));
  const curvature = ts.map(
    (_, i) =>
      at(ts, i + 3 * density).dot(norm(at(ts, i - 3 * density))) /
      (6 * step * density),
  );
  const median = (i, fn) =>
    Array.from({ length: 7 }, (_, k) => fn(at(sections, i + k - 3))).sort(
      (a, b) => a - b,
    )[3];
  const speed = curvature.map((k) =>
    Math.min(91, Math.sqrt(17 / Math.max(0.00001, Math.abs(k)))),
  );
  for (let i = 2 * speed.length - 1; i >= 0; i--)
    speed[i % speed.length] = Math.min(
      at(speed, i),
      Math.sqrt(at(speed, i + 1) ** 2 + 48 * step),
    );
  for (let i = 0; i < 2 * speed.length; i++)
    speed[i % speed.length] = Math.min(
      at(speed, i),
      Math.sqrt(at(speed, i - 1) ** 2 + 19 * step),
    );
  const samples = ps.map((p, i) => {
    const q = sections[i],
      s = round(i * step);
    const asphaltHalf = clamp(median(i, (a) => (a.right - a.left) / 2) || 6, 3, 9);
    const wall = (k) =>
      round(
        Math.max(
          3,
          median(i, (a) => a.walls[k]),
        ),
      );
    // The simulator uses a symmetric road width. Never extend a legal edge through Armco.
    const half = Math.min(asphaltHalf, wall(0), wall(1));
    const kerb = (sign) =>
      +q.kerbs.some((a) => Math.abs((a.a + a.b) / 2 - sign * half) < 2);
    // The Dubai banking exceeds a 14% cross slope. Preserve the high side of the bend.
    const yProf = j.metadata.latProfileOffsets.map((x) =>
      round(
        x === 0
          ? p.y
          : clamp(
              q.height(x) ?? p.y,
              p.y - (id === "dubai" ? 0.27 : 0.14) * Math.abs(x),
              p.y + (id === "dubai" ? 0.27 : 0.14) * Math.abs(x),
            ),
      ),
    );
    const line = clamp(
      (curvature[i] -
        0.5 *
          (at(curvature, i - 21 * density) + at(curvature, i + 21 * density))) *
        170,
      -half + 1.6,
      half - 1.6,
    );
    const v = at(speed, i + 1) - speed[i];
    return {
      s,
      p: xyz(p),
      r: [0, 0, 0],
      t: xyz(ts[i]),
      yProf,
      ro: line,
      roGt3: line,
      w: round(half * 2),
      b: 0,
      g: 1,
      v: round(speed[i] * 3.6),
      gas: +(v >= 0),
      brk: +(v < -0.05),
      sec: Math.floor((i * 3) / ps.length) + 1,
      turn: 0,
      zone: "straight",
      kL: kerb(-1),
      kR: kerb(1),
      rL: round(Math.max(0, wall(0) - half)),
      rR: round(Math.max(0, wall(1) - half)),
      gL: 0,
      gR: 0,
      wL: wall(0),
      wR: wall(1),
    };
  });
  const edge = (i, x) =>
    xyz(
      ps[i]
        .clone()
        .addScaledVector(norm(ts[i]), x)
        .setY(sections[i].height(x) ?? ps[i].y),
    );
  const gate = (i) => ({
    s: samples[i].s,
    left: edge(i, -samples[i].w / 2),
    right: edge(i, samples[i].w / 2),
    normal: samples[i].t,
  });
  const peaks = [];
  for (const i of curvature
    .map((_, i) => i)
    .sort((a, b) => Math.abs(curvature[b]) - Math.abs(curvature[a]))) {
    if (Math.abs(curvature[i]) < 0.0055) break;
    if (
      Math.abs(
        Array.from({ length: 18 * density + 1 }, (_, k) =>
          at(curvature, i + k - 9 * density),
        ).reduce((a, b) => a + b) * step,
      ) < 0.17
    )
      continue;
    if (
      peaks.every(
        (k) =>
          Math.min(Math.abs(k - i), ps.length - Math.abs(k - i)) * step >
          (curvature[k] * curvature[i] > 0 ? 110 : 34),
      )
    )
      peaks.push(i);
  }
  peaks.sort((a, b) => a - b);
  j.turns = peaks.map((i, k) => {
    const number = k + 1,
      name = "Turn " + number,
      direction = curvature[i] > 0 ? "right" : "left";
    let angle = 0;
    for (let n = -18; n <= 18; n++) {
      if (at(curvature, i + n) * curvature[i] <= 0) continue;
      angle += Math.abs(at(curvature, i + n)) * step;
      const a = at(samples, i + n);
      a.zone = "turn_" + number;
      a.turn = number;
    }
    return {
      number,
      name,
      complexName: name,
      sector: samples[i].sec,
      elevationM: samples[i].p[1],
      bankingDeg: 0,
      apexSpeedKmh: Math.round(samples[i].v),
      gear: clamp(Math.floor(samples[i].v / 39), 1, 8),
      direction,
      radiusM: Math.round(1 / Math.abs(curvature[i])),
      angleDeg: Math.round((angle * 180) / Math.PI),
      description: direction + " turn",
      sApprox: samples[i].s,
    };
  });
  const offsets = samples.map((a) => a.ro);
  samples.forEach((a, i) => {
    const value =
      Array.from(
        { length: 16 * density + 1 },
        (_, k) =>
          at(offsets, i + k - 8 * density) *
          (8 * density + 1 - Math.abs(k - 8 * density)),
      ).reduce((x, y) => x + y) /
      (8 * density + 1) ** 2;
    const limit = Math.min(a.w / 2, a.wL, a.wR) - 1.45;
    a.ro = round(clamp(value, -limit, limit));
    a.roGt3 = round(0.85 * a.ro);
  });
  j.samples = samples;
  j.boundaries = {
    spacingM: step,
    left: samples.map((a, i) => edge(i, -a.w / 2)),
    right: samples.map((a, i) => edge(i, a.w / 2)),
    wallLeft: samples.map((a, i) => edge(i, -a.wL)),
    wallRight: samples.map((a, i) => edge(i, a.wR)),
  };
  j.sectors = [0, 1, 2].map((k) => {
    const i = Math.ceil((k * ps.length) / 3);
    return {
      id: k + 1,
      startS: samples[i].s,
      endS: samples[Math.ceil(((k + 1) * ps.length) / 3)]?.s ?? length,
      gate: gate(i),
    };
  });
  j.checkpoints = [...new Set([0, ...peaks])].map((i, id) => ({
    id,
    ...gate(i),
  }));
  j.spawnGrid = Array.from({ length: 20 }, (_, k) => {
    const s = round(length - 6 - 8 * k),
      i = Math.floor(s / step),
      u = s / step - i;
    const f = ts[i]
      .clone()
      .lerp(at(ts, i + 1), u)
      .normalize();
    const lateral = (k % 2 ? -1 : 1) * Math.min(2.4, samples[i].w / 2 - 1.5);
    const pos = ps[i]
      .clone()
      .lerp(at(ps, i + 1), u)
      .addScaledVector(norm(f), lateral);
    pos.y = query(pos, f).height(0) ?? pos.y;
    return {
      slot: k + 1,
      s,
      lateral,
      position: xyz(pos),
      yawRad: round(Math.atan2(f.x, f.z)),
      forward: xyz(f),
    };
  });
  j.cameras = peaks.map((i, k) => {
    const position = ps[i]
      .clone()
      .addScaledVector(norm(ts[i]), Math.sign(curvature[i]) * -12);
    position.y += 5;
    return {
      name: "CAM_" + (k + 1),
      position: xyz(position),
      forward: xyz(ps[i].clone().sub(position).normalize()),
      up: [0, 1, 0],
      minFov: 16,
      maxFov: 48,
      inPoint: k ? round(peaks[k - 1] / ps.length) : 0,
      outPoint: k === peaks.length - 1 ? 1 : round(i / ps.length),
    };
  });
  const straights = [];
  let from = 0;
  for (let i = 0; i <= ps.length; i++)
    if (i === ps.length || Math.abs(curvature[i]) > 0.0025) {
      if ((i - from) * step > 120) straights.push({ from, to: i });
      from = i + 1;
    }
  j.drsZones = straights
    .sort((a, b) => b.to - b.from - (a.to - a.from))
    .slice(0, 2)
    .map(({ from, to }, k) => ({
      id: "DRS_" + (k + 1),
      detection: round(
        ((from - 35 * density + ps.length) % ps.length) / ps.length,
      ),
      start: round((from + 5 * density) / ps.length),
      end: round((to - 20 * density) / ps.length),
    }));
  const ys = ps.map((p) => p.y);
  Object.assign(j.metadata, {
    lengthMeters: length,
    sampleSpacingM: step,
    elevationRangeM: [round(Math.min(...ys)), round(Math.max(...ys))],
    description: j.metadata.name + " · " + (length / 1000).toFixed(2) + " km",
  });
  console.log(
    id,
    length,
    "turns",
    peaks.length,
    "outside",
    bad.length,
    bad.slice(0, 6),
    "max grade",
    Math.max(...ts.map((t) => Math.abs(t.y))).toFixed(3),
    "measured walls",
    samples.filter((s) => s.wL < 32 || s.wR < 32).length,
  );
  fs.writeFileSync(
    backup + "/" + id + ".misses",
    JSON.stringify(bad.map((i) => [i, ...samples[i].p])),
  );
  fs.writeFileSync(file, JSON.stringify(j));
}
