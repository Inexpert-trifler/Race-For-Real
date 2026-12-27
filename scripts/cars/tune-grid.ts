// Approximate dry setups for gameplay. Only the era limits and gear counts
// are constraints, not claims of manufacturer or team calibration.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { VEHICLE_MODELS } from "../../src/lib/cars/vehicle-models";
import { modCarProfile } from "../../src/lib/mods/mod-content";
const dir = "public/mods/rfr.f1-grid";
const manifest = JSON.parse(readFileSync(dir + "/mod.json", "utf8"));
manifest.version = "1.2.0";
manifest.description =
  "Formula grid and the original Apex prototype. Estimated setups.";
if (!manifest.cars.some((c: { id: string }) => c.id === "apex"))
  manifest.cars.push({
    id: "apex",
    title: "RFR Apex",
    sub: "Concept · hybrid · 8-speed",
    badge: "APEX",
    classId: "f1",
    year: 2026,
    credit: { author: "Race For Real", license: "Original model" },
    model: "cars/apex/apex.glb",
    sound: { car: "lc26" },
  });
const setups: Record<string, number[]> = {
  // mass kg, final drive, steering lock, body drag, power multiplier, shift ms
  rb22: [768, 4.73, 19.6, 0.292, 1, 15],
  sf26: [768, 4.79, 20, 0.296, 1.002, 16],
  w17: [769, 4.68, 19.2, 0.288, 1.005, 15],
  r26: [773, 4.82, 19.8, 0.303, 0.988, 17],
  mac26: [776, 4.76, 19.4, 0.309, 0.98, 18],
  mp425: [620, 5.32, 18.8, 0.52, 0.964, 25],
  e20: [640, 5.45, 19.4, 0.55, 0.945, 24],
  vjm05: [640, 5.36, 19, 0.53, 0.96, 26],
  f112: [644, 5.51, 18.6, 0.57, 0.923, 30],
  apex: [795, 4.94, 21, 0.315, 0.965, 20],
};
for (const car of manifest.cars) {
  const [totalMassKg, finalDrive, maxRoadWheelDeg, drag, power, shift] =
    setups[car.id];
  const classic = car.year < 2026;
  const base = classic ? "f1-2007" : "lc26";
  const cfg = VEHICLE_MODELS[base].simProfile!.config;
  const powerCurve = cfg.engine.powerCurve.map(([rpm, kw]) => [
    Math.round(rpm * (classic ? 18 / 19 : 1)),
    Number((kw * power).toFixed(3)),
  ]);
  const file = "cars/" + car.id + "/physics.json";
  car.physics = { base, file };
  const patch = {
    format: 1,
    profile: {
      config: {
        engine: { powerCurve },
        chassis: { totalMassKg, maxRoadWheelDeg },
        aero: { drag },
        gearbox: {
          finalDrive,
          shiftTimeS: shift / 1000,
          ...(classic
            ? {
                gears: {
                  redline_rpm: 18000,
                  upshift_rpm: 17750,
                  downshift_rpm: 12200,
                  brake_downshift_rpm: 16900,
                },
              }
            : {}),
        },
      },
    },
  };
  const check = modCarProfile(manifest, car, patch, undefined);
  if (!check.ok) throw Error(check.errors.join("\n"));
  mkdirSync(dir + "/cars/" + car.id, { recursive: true });
  writeFileSync(dir + "/" + file, JSON.stringify(patch, null, 2) + "\n");
}
writeFileSync(dir + "/mod.json", JSON.stringify(manifest, null, 2) + "\n");
