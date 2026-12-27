import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { modCarProfile, modDefinitions } from "../../src/lib/mods/mod-content";
import { validateModManifest } from "../../src/lib/mods/mod-manifest";
import { setActiveTrack, getActiveTrackData } from "../../src/lib/track-data";
import { F12026CarSim } from "../../src/lib/sim/f12026-car/F12026CarSim";
const read = (f: string) => JSON.parse(readFileSync("public/" + f, "utf8"));
setActiveTrack("test_pad", read("tracks/test_pad/track_data.json"));
const track = getActiveTrackData();
for (const { id } of read("mods/_index.json").packages) {
  const dir = "mods/" + id + "/";
  const result = validateModManifest(read(dir + "mod.json"), modDefinitions());
  if (!result.ok) throw Error(result.errors.join("\n"));
  for (const c of result.manifest.cars ?? []) {
    assert(typeof c.physics === "object");
    const parsed = modCarProfile(
      result.manifest,
      c,
      read(dir + c.physics.file),
      undefined,
    );
    if (!parsed.ok) throw Error(parsed.errors.join("\n"));
    const car = new F12026CarSim(track, null, parsed.profile);
    const s = track.totalLengthM - 160;
    const { position, tangent } = track.getSampleAtDistance(s);
    car.restorePose({
      x: position.x,
      z: position.z,
      yawRad: Math.atan2(tangent.x, tangent.z),
      speedMs: 6,
      s,
    });
    let peak = 0,
      gear = 0,
      speed = 0,
      turn = 0;
    for (let i = 0; i < 600; i++) {
      const t = car.step(1 / 120, {
        throttle: i < 360 ? 1 : 0,
        brake: i >= 360 ? 1 : 0,
        analogSteer: i >= 360 && i < 404 ? 0.14 : 0,
      });
      speed = t.speedKmh;
      peak = Math.max(peak, speed);
      gear = Math.max(gear, t.gear);
      const { x, z } = car.vehicle.position;
      assert(Number.isFinite(speed + x + z), c.id);
      if (i >= 360)
        turn = Math.max(
          turn,
          Math.abs((x - position.x) * tangent.z - (z - position.z) * tangent.x),
        );
    }
    console.log(
      c.id,
      Math.round(peak),
      gear,
      Math.round(speed),
      turn.toFixed(2),
    );
    assert(gear >= 2 && peak > 32 && speed < peak * 0.75 && turn > 0.01, c.id);
  }
}
