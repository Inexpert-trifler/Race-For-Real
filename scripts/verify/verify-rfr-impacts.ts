import { readFileSync, readdirSync, existsSync } from "node:fs";
import { setActiveTrack, getActiveTrackData } from "../../src/lib/track-data";
import { trackPerimeter } from "../../src/lib/track-perimeter";
import { createLc26Sim } from "../../src/lib/sim/f12026-car/Lc26Sim";
import { createF12007Sim } from "../../src/lib/sim/f1-2007/F12007Sim";

for (const id of readdirSync("public/tracks")) {
  const path = "public/tracks/" + id + "/track_data.json";
  if (!existsSync(path)) continue;
  setActiveTrack(id, JSON.parse(readFileSync(path, "utf8")));
  const track = getActiveTrackData();
  let hits = 0,
    escapes = 0;
  for (const create of [createLc26Sim, createF12007Sim]) {
    const car = create(track);
    // Approach each wall nearly head-on from a point on the starting straight.
    for (const side of [-1, 1]) {
      const s = track.totalLengthM - 40;
      const sample = track.getSampleAtDistance(s);
      const facing = sample.binormal.clone().multiplyScalar(side);
      const start = sample.position
        .clone()
        .addScaledVector(facing, Math.max(0, trackPerimeter(sample, side) - 7));
      car.restorePose({
        x: start.x,
        z: start.z,
        yawRad: Math.atan2(facing.x, facing.z),
        speedMs: 24,
        s,
      });
      let contact = false;
      for (let i = 0; i < 80; i++) {
        const telemetry = car.step(1 / 120, {
          throttle: 0,
          brake: 0,
          analogSteer: 0,
        });
        const { x, z } = car.vehicle.position;
        const p = track.projectWorldToTrack(x, z, s);
        if (
          !(
            Math.abs(p.lateralOffset) <=
            trackPerimeter(p.sample, Math.sign(p.lateralOffset)) + 0.05
          )
        ) {
          escapes++;
          break;
        }
        // A frame may contain multiple 500 Hz steps. The event persists after rebound.
        contact ||= !!telemetry.f12026?.wallImpact;
      }
      hits += Number(contact);
    }
  }
  console.log(id, hits, "contacts of 4,", escapes, "escapes");
  if (hits !== 4 || escapes) process.exitCode = 1;
}
