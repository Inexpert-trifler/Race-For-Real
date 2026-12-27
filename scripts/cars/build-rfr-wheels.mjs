// Rebuild the optimized grid in place. Keep a pristine local copy for repeatable imports.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  compactPrimitive,
  transformPrimitive,
  dequantize,
  prune,
} from "@gltf-transform/functions";
import { Box3, Vector3, Matrix4 } from "three";
import {
  mkdirSync,
  readdirSync,
  existsSync,
  copyFileSync,
  renameSync,
} from "node:fs";
import assert from "node:assert/strict";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const dir = "public/mods/rfr.f1-grid/cars";
const backup = "artifacts/rfr-originals";
mkdirSync(backup, { recursive: true });
const bounds = (p) => {
  const a = p.getAttribute("POSITION");
  return new Box3(new Vector3(...a.getMin([])), new Vector3(...a.getMax([])));
};
const move = (p, centre) =>
  transformPrimitive(
    p,
    new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z).elements,
  );
for (const id of readdirSync(dir)) {
  if (id === "apex") continue; // Generated with its own rig by build-apex.mjs
  const path = `${dir}/${id}/${id}.glb`;
  if (!existsSync(path)) continue;
  const original = `${backup}/${id}.glb`;
  if (!existsSync(original)) copyFileSync(path, original);
  const doc = await io.read(original);
  const root = doc.getRoot();
  if (root.listNodes().some((n) => n.getExtras().wheelCentres)) continue;
  await doc.transform(dequantize());
  const scene = root.listScenes()[0];
  const bins = { LF: [], RF: [], LR: [], RR: [] };
  const steering = [];
  const staticParts = [];
  for (const n of root.listNodes()) {
    const mesh = n.getMesh();
    for (const p of mesh?.listPrimitives() ?? []) {
      const name = p.getMaterial()?.getName() ?? "";
      if (/rim_blur|wheel_blur/i.test(name)) {
        mesh.removePrimitive(p);
        continue;
      }
      const driver =
        /steering|mclarensw|(^|_)sw([_.]|$)/i.test(name) ||
        (["w17", "sf26"].includes(id) &&
          /lcd|kers_|clearled|clared|rev_lights|indicator_lights|whitelight/i.test(
            name,
          ));
      if (
        !driver &&
        !/tyre|tread|sidewall|wheel_hub|_wheel(\.|$)|^discs|^brake/i.test(name)
      )
        continue;
      mesh.removePrimitive(p);
      compactPrimitive(p);
      transformPrimitive(p, n.getWorldMatrix());
      if (driver) {
        steering.push(p);
        continue;
      }
      // Exclude stray geometry sharing a rim material (e.g. the Force India).
      const pos = p.getAttribute("POSITION").getArray();
      const indices = p.getIndices().getArray();
      const pieces = new Map();
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i],
          b = indices[i + 1],
          c = indices[i + 2];
        const mean = (k) =>
          (pos[3 * a + k] + pos[3 * b + k] + pos[3 * c + k]) / 3;
        const x = mean(0),
          z = mean(2);
        const key =
          Math.abs(x) < 0.48 || Math.abs(z) < 1 || mean(1) > 0.76
            ? "body"
            : (x > 0 ? "L" : "R") + (z > 0 ? "F" : "R");
        if (!pieces.has(key)) pieces.set(key, []);
        pieces.get(key).push(a, b, c);
      }
      for (const [key, idx] of pieces) {
        const piece = compactPrimitive(
          p
            .clone()
            .setIndices(doc.createAccessor().setArray(new Uint32Array(idx))),
        );
        if (key === "body") staticParts.push(piece);
        else bins[key].push({ piece, name, box: bounds(piece) });
      }
    }
    if (mesh && !mesh.listPrimitives().length) n.setMesh(null);
  }
  const extras = { wheelCentres: {}, tyreRadius: {}, tyreHalfWidth: {} };
  const car = doc.createNode("CAR");
  const body = doc.createNode("BODY");
  for (const n of scene.listChildren()) {
    scene.removeChild(n);
    body.addChild(n);
  }
  scene.addChild(car);
  car.addChild(body);
  const add = (parent, name, p) =>
    parent.addChild(
      doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)),
    );
  staticParts.forEach((p, i) => add(body, "Fixed_" + i, p));
  let lift = 0;
  for (const [side, parts] of Object.entries(bins)) {
    parts.sort(
      (a, b) => b.box.getSize(new Vector3()).y - a.box.getSize(new Vector3()).y,
    );
    const rubber = parts.filter((p) => /tyre|tread|sidewall/i.test(p.name));
    const box = rubber.reduce((b, p) => b.union(p.box), new Box3());
    const centre = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const radius = size.y / 2;
    assert(
      radius > 0.29 &&
        radius < 0.39 &&
        Math.abs(size.z - size.y) < 0.025 &&
        size.x < 0.5,
      id + side + " " + size.toArray(),
    );
    lift += radius / 4 - centre.y / 4;
    const name = "WHEEL_" + side;
    extras.wheelCentres[name] = [centre.x, radius, centre.z];
    extras.tyreRadius[side] = radius;
    extras.tyreHalfWidth[side] = size.x / 2;
    const wheel = doc
      .createNode(name)
      .setTranslation(extras.wheelCentres[name]);
    car.addChild(wheel);
    let rim = false;
    for (const [i, part] of parts.entries()) {
      const isRim = !rim && /wheel/i.test(part.name);
      const suffix = part === rubber[0] ? "TYRE" : isRim ? "RIM" : "PART_" + i;
      rim ||= isRim;
      move(part.piece, centre);
      add(wheel, name + "_" + suffix, part.piece);
    }
    assert(rim, id + " missing rim");
  }
  body.setTranslation([0, lift, 0]);
  assert(steering.length, id + " missing steering assembly");
  const hub = steering
    .reduce((b, p) => b.union(bounds(p)), new Box3())
    .getCenter(new Vector3());
  const steer = doc.createNode("STEER").setTranslation(hub.toArray());
  body.addChild(steer);
  steering.forEach((p, i) => {
    move(p, hub);
    add(steer, "Controls_" + i, p);
  });
  extras.steer = { pos: [0, hub.y + lift, hub.z] };
  extras.steerBase = extras.steer.pos;
  extras.wheelbaseM =
    extras.wheelCentres.WHEEL_LF[2] - extras.wheelCentres.WHEEL_LR[2];
  extras.cameras = {
    cockpit: {
      pos: [0, hub.y + lift + 0.21, hub.z - 0.43],
      pitchDeg: -4,
      fov: 65,
    },
    tcam: {
      pos: [0.09, hub.y + lift + 0.76, hub.z - 0.73],
      pitchDeg: -11,
      fov: 62,
    },
    dash: {
      pos: [0, hub.y + lift + 0.18, hub.z - 0.18],
      pitchDeg: -3,
      fov: 63,
    },
    bumper: {
      pos: [0, 0.57, extras.wheelCentres.WHEEL_LF[2] + 0.86],
      pitchDeg: -2,
      fov: 62,
    },
    nearChase: { pos: [0, 1.95, -5.35], pitchDeg: -10, fov: 60 },
    farChase: { pos: [0, 2.55, -7.2], pitchDeg: -10, fov: 60 },
  };
  car.setExtras(extras);
  await doc.transform(prune({ keepExtras: true }));
  const bytes = await io.writeBinary(doc);
  assert(bytes.length < 25 * 1024 ** 2);
  const tmp = path + ".tmp.glb";
  await io.write(tmp, doc);
  renameSync(tmp, path);
  console.log(
    id,
    (bytes.length / 1024 ** 2).toFixed(2) + " MiB",
    Object.values(extras.tyreRadius).map((v) => v.toFixed(3)),
  );
}
