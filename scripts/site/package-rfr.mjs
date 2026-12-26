// Only ship standalone content from the generated static export. Never modify public/ here.
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import assert from "node:assert/strict";

const proceduralTracks = [
  "monza_gp",
  "spa_gp",
  "redbull_gp",
  "silverstone_gp",
  "suzuka_gp",
  "hungaroring_gp",
  "test_pad",
];
const modelTracks = [
  "monaco_rr3",
  "suzuka_rr3",
  "catalunya_rr3",
  "dubai_rr3",
  "leipzig_rr3",
];
const tracks = [...proceduralTracks, ...modelTracks];
const packages = ["rfr.f1-grid", "test.pontiac-1958"];
const keep = (folder, names) => {
  for (const entry of readdirSync(folder)) {
    if (!names.includes(entry))
      rmSync(join(folder, entry), { recursive: true });
  }
};
assert(existsSync("out/index.html"));
assert(
  process.env.NEXT_PUBLIC_HOSTED_CONTENT !== "1",
  "Hosted content cannot be used in a standalone build.",
);
keep("out/tracks", ["index.json", ...tracks]);
keep("out/mods", ["_index.json", ...packages]);
for (const id of proceduralTracks) {
  const path = "out/tracks/" + id;
  keep(path, ["track_data.json", "LICENSE.md"]);
  assert(existsSync(path + "/track_data.json"), id + " is missing");
}
for (const id of modelTracks) {
  const path = "out/tracks/" + id;
  keep(path, ["track_data.json", "track.glb", "LICENSE.md"]);
  assert(existsSync(path + "/track_data.json"), id + " track_data.json is missing");
  assert(existsSync(path + "/track.glb"), id + " track.glb is missing");
}
for (const path of ["cars", "lc26", "gt3", "music", "press"])
  rmSync("out/" + path, { recursive: true, force: true });
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const liveTracks = json("out/tracks/index.json").filter((t) => tracks.includes(t.id));
assert.deepEqual(new Set(liveTracks.map((t) => t.id)), new Set(proceduralTracks));
writeFileSync("out/tracks/index.json", JSON.stringify(liveTracks));
assert.deepEqual(
  json("out/mods/_index.json").packages.map((p) => p.id),
  packages,
);
for (const id of packages) {
  const path = "out/mods/" + id;
  for (const car of json(path + "/mod.json").cars)
    assert(existsSync(join(path, car.model)), car.title);
}
assert(existsSync("out/mods/rfr.f1-grid/SOURCES.md"));

// Package the working source corresponding to this build, including uncommitted edits.
// Read only the project code, build inputs and notices, excluding private configs and third-party game media.
const roots = [
  "src",
  "scripts",
  "cloudflare",
  "public/tracks/index.json",
  "public/branding",
  "public/audio",
  "public/basis",
  "public/sw.js",
  "public/surface",
  "public/_headers",
  "public/favicon.ico",
  "test-content/tracks/test_pad",
  "package.json",
  "package-lock.json",
  "next.config.ts",
  "postcss.config.mjs",
  "tsconfig.json",
  "wrangler.jsonc",
  "README.md",
  "LICENSE",
  "ADDITIONAL-TERMS.md",
  "TRADEMARK.md",
  "THIRD_PARTY_NOTICES.md",
  "CREDITS.md",
];
const files = execFileSync("git", ["ls-files", "-z", "--", ...roots], {
  encoding: "utf8",
})
  .split("\0")
  .filter(
    (f) =>
      f &&
      existsSync(f) &&
      !/^scripts\/.*\.(jpg|png|glb|zip|webp|mp4|wav)$/i.test(f),
  );
const additions = [
  "scripts/site/package-rfr.mjs",
  "public/branding/race-for-real-logo.svg",
  "scripts/cars/build-rfr-wheels.mjs",
  "scripts/tracks/build-rfr-circuits.ts",
  "scripts/tracks/refine-rfr.mjs",
  "scripts/verify/verify-rfr.ts",
  ...roots.filter((f) => existsSync(f) && statSync(f).isFile()),
];
const source = [
  ...new Set([
    ...files,
    ...additions,
    "scripts/verify/verify-rfr-impacts.ts",
    "scripts/verify/verify-rfr-wheels.ts",
  ]),
];
execFileSync("tar", ["-czf", "out/source.tar.gz", "--null", "-T", "-"], {
  input: source.join("\0") + "\0",
  env: { ...process.env, COPYFILE_DISABLE: "1" },
});
for (const file of readdirSync("out", { recursive: true })) {
  assert(
    statSync(join("out", file)).size <= 25 * 1024 ** 2,
    "Oversized asset " + file,
  );
}
console.log(
  "Packaged",
  tracks.length,
  "standalone circuits and",
  source.length,
  "source files.",
);
