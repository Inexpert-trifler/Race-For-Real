import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import {
  setActiveTrack,
  getActiveTrackData,
  evaluateSampleLateralHeightM,
} from "../../src/lib/track-data";
import { Vector3 } from "three";
import { strict as assert } from "node:assert";

for (const id of readdirSync("public/tracks")) {
  const dir = "public/tracks/" + id;
  if (!existsSync(dir + "/track_data.json")) continue;
  const raw = JSON.parse(readFileSync(dir + "/track_data.json", "utf8"));
  const gates = new Set<number>(raw.checkpoints.map((gate: { s: number }) => gate.s));
  assert(gates.has(0), id + " missing start gate");
  for (const turn of raw.turns)
    assert(gates.has(turn.sApprox), id + " missing turn checkpoint at " + turn.sApprox);
  for (const sample of raw.samples) {
    assert(sample.w / 2 <= Math.min(sample.wL, sample.wR) + 0.001, id + " edge through barrier at " + sample.s);
    for (const line of [sample.ro, sample.roGt3])
      assert(Math.abs(line ?? 0) <= sample.w / 2 - 1, id + " racing line outside at " + sample.s);
    assert(sample.yProf?.length === 9 && sample.yProf.every(Number.isFinite), id + " invalid road profile");
  }
  setActiveTrack(id, raw);
  const { samples } = getActiveTrackData();
  let grade = 0,
    error = 0,
    intersections = 0,
    bridges = 0;
  const p = (i: number) => samples[i % samples.length].position;
  for (let i = 0; i < samples.length; i++) {
    const a = p(i),
      b = p(i + 1);
    error = Math.max(
      error,
      Math.abs(evaluateSampleLateralHeightM(samples[i], 0) - a.y),
    );
    grade = Math.max(
      grade,
      Math.abs(a.y - b.y) / Math.hypot(b.x - a.x, b.z - a.z),
    );
    for (let k = i + 2; k < samples.length; k++) {
      if (!i && k === samples.length - 1) continue;
      const c = p(k),
        d = p(k + 1);
      const det = (b.x - a.x) * (d.z - c.z) - (b.z - a.z) * (d.x - c.x);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((c.x - a.x) * (d.z - c.z) - (c.z - a.z) * (d.x - c.x)) / det;
      const v = ((c.x - a.x) * (b.z - a.z) - (c.z - a.z) * (b.x - a.x)) / det;
      if (u > 0 && u < 1 && v > 0 && v < 1) {
        if (Math.abs(a.y + u * (b.y - a.y) - c.y - v * (d.y - c.y)) > 3)
          bridges++;
        else intersections++;
      }
    }
  }
  const grid = raw.spawnGrid.map(
    (g: { position: number[] }) => new Vector3(...g.position),
  );
  const clearance = Math.min(
    ...grid.slice(1).map((v: Vector3, i: number) => v.distanceTo(grid[i])),
  );
  const mib = id.endsWith("_rr3")
    ? statSync(dir + "/track.glb").size / 1024 ** 2
    : 0;
  console.log(
    id,
    raw.metadata.lengthMeters,
    "height",
    error.toFixed(5),
    "grade %",
    (grade * 100).toFixed(1),
    "crossings",
    intersections,
    "bridges",
    bridges,
    "slots",
    grid.length,
    "min spacing",
    clearance.toFixed(1),
    "MiB",
    mib.toFixed(1),
  );
  if (
    !(
      error < 0.05 &&
      grade < 0.18 &&
      intersections === 0 &&
      grid.length === 20 &&
      clearance > 5 &&
      mib < 25
    )
  )
    process.exitCode = 1;
  assert(
    samples.every((s) => Number.isFinite(s.position.length()) && s.width > 0),
  );
}
