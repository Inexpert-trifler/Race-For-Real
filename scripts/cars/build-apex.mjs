// Original open-wheel concept. Geometry in metres, +Z forward.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
const path = "public/mods/rfr.f1-grid/cars/apex/";
const car = new T.Group(),
  body = new T.Group();
car.name = "CAR";
body.name = "BODY";
car.add(body);
const paint = (color, metalness, roughness) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const copper = paint(0xff5316, 0.62, 0.22),
  graphite = paint(0x202631, 0.4, 0.38),
  ice = paint(0x51fff2, 0.31, 0.24),
  rubber = paint(0x14141a, 0, 0.81),
  alloy = paint(0xcbd6db, 0.83, 0.26);
const parts = new Map();
function add(m, g, x, y, z) {
  if (!parts.has(m)) parts.set(m, []);
  parts.get(m).push(g.translate(x, y, z).toNonIndexed());
}
const plate = (m, x, y, z, w, h, d, a = 0) =>
  add(m, new T.BoxGeometry(w, h, d).rotateX(a), x, y, z);
function brace(x, y, z, X, Y, Z, r = 0.019, m = graphite) {
  const v = new T.Vector3(X - x, Y - y, Z - z);
  const g = new T.CylinderGeometry(r, r, v.length(), 10);
  g.applyQuaternion(
    new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      v.normalize(),
    ),
  );
  add(m, g, (x + X) / 2, (y + Y) / 2, (z + Z) / 2);
}
function shell(m, rows) {
  const p = [],
    idx = [];
  for (const [z, x, y, w, h] of rows)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        j = p.length / 3,
        k = i === 23 ? j - 23 : j + 1;
      p.push(x + w * Math.cos(a), y + h * Math.sin(a), z);
      if (j >= 24) idx.push(j - 24, k - 24, j, j, k - 24, k);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2),
  );
  add(m, g, 0, 0, 0);
}
shell(copper, [
  [-2, 0, 0.32, 0, 0],
  [-1, 0, 0.39, 0.34, 0.29],
  [0, 0, 0.34, 0.37, 0.24],
  [0.76, 0, 0.38, 0.32, 0.22],
  [1.7, 0, 0.35, 0.16, 0.14],
  [2.54, 0, 0.22, 0.09, 0.09],
  [2.61, 0, 0.22, 0, 0],
]);
shell(graphite, [
  [-1.97, 0, 0.31, 0, 0],
  [-0.73, 0, 0.58, 0.26, 0.4],
  [-0.54, 0, 0.57, 0.25, 0.44],
  [-0.46, 0, 0.57, 0, 0],
]);
plate(graphite, 0, 0.084, -0.25, 1.53, 0.052, 2.53);
plate(graphite, 0, 0.105, 2.39, 1.85, 0.043, 0.39, 0.13);
plate(copper, 0, 0.84, -2.03, 1.04, 0.07, 0.34, -0.27);
plate(ice, 0, 0.951, -2.17, 1.04, 0.035, 0.14, -0.22);
plate(graphite, 0, 0.55, -2, 0.075, 0.62, 0.12);
const steer = new T.Mesh(new T.BoxGeometry(0.29, 0.15, 0.065), graphite);
steer.name = "STEER";
steer.position.set(0, 0.67, 0.32);
body.add(steer);
const extras = (car.userData = {
  wheelCentres: {},
  tyreRadius: {},
  tyreHalfWidth: {},
  wheelbaseM: 3.4,
  steer: { pos: steer.position.toArray() },
  steerBase: steer.position.toArray(),
  cameras: {},
});
for (const [name, y, z, pitchDeg, fov] of [
  ["cockpit", 0.88, -0.11, -4, 65],
  ["dash", 0.85, 0.14, -3, 63],
  ["bumper", 0.57, 2.68, -2, 62],
  ["tcam", 1.43, -0.41, -11, 62],
  ["nearChase", 1.95, -5.35, -10, 60],
  ["farChase", 2.55, -7.2, -10, 60],
])
  extras.cameras[name] = { pos: [0, y, z], pitchDeg, fov };
for (const s of [-1, 1]) {
  shell(copper, [
    [-1.41, s * 0.31, 0.25, 0, 0],
    [-0.72, s * 0.44, 0.27, 0.24, 0.15],
    [0.32, s * 0.53, 0.29, 0.28, 0.23],
    [0.62, s * 0.51, 0.29, 0.23, 0.18],
    [0.65, s * 0.51, 0.29, 0, 0],
  ]);
  plate(graphite, s * 0.51, 0.31, 0.655, 0.35, 0.18, 0.018);
  plate(ice, s * 0.753, 0.126, -0.23, 0.032, 0.064, 2.42);
  for (let j = 0; j < 6; j++)
    plate(
      graphite,
      s * 0.54,
      0.495 - j * 0.014,
      0.15 - j * 0.095,
      0.26,
      0.018,
      0.042,
      0.22,
    );
  plate(graphite, s * 0.51, 0.746, -2.06, 0.035, 0.48, 0.44);
  plate(copper, s * 0.91, 0.18, 2.38, 0.036, 0.23, 0.43);
  for (let i = 0; i < 3; i++)
    plate(
      i === 2 ? ice : graphite,
      s * 0.49,
      0.155 + i * 0.052,
      2.42 - i * 0.114,
      0.8,
      0.024,
      0.15,
      0.18,
    );
  brace(s * 0.27, 0.57, -0.44, s * 0.29, 0.91, -0.31, 0.034);
  brace(s * 0.29, 0.91, -0.31, 0, 0.84, 0.55, 0.033);
  brace(s * 0.25, 0.47, 0.62, s * 0.56, 0.65, 0.55);
  plate(ice, s * 0.56, 0.65, 0.55, 0.16, 0.08, 0.09);
  for (const z of [-1.7, 1.7]) {
    const x = s * 0.79,
      side = (s > 0 ? "L" : "R") + (z > 0 ? "F" : "R"),
      name = "WHEEL_" + side,
      w = z > 0 ? 0.28 : 0.34;
    for (const h of [0.19, 0.31])
      for (const a of [-1, 1])
        brace(x, 0.33, z, s * 0.075, h + (z > 0 ? 0.08 : 0), z + 0.29 * a);
    const wheel = new T.Group();
    wheel.name = name;
    wheel.position.set(x, 0.36, z);
    car.add(wheel);
    extras.wheelCentres[name] = wheel.position.toArray();
    extras.tyreRadius[side] = 0.36;
    extras.tyreHalfWidth[side] = w / 2;
    for (const [part, r, d, m] of [
      ["TYRE", 0.36, w, rubber],
      ["RIM", 0.247, w + 0.009, graphite],
      ["HUB", 0.061, w + 0.024, copper],
    ]) {
      const mesh = new T.Mesh(
        new T.CylinderGeometry(r, r, d, 48).rotateZ(Math.PI / 2),
        m,
      );
      mesh.name = name + "_" + part;
      wheel.add(mesh);
    }
    const spokes = [];
    for (let j = 0; j < 10; j++)
      spokes.push(
        new T.BoxGeometry(0.012, 0.022, 0.19)
          .translate(s * (w / 2 + 0.01), 0, 0.142)
          .rotateX((j * Math.PI) / 5),
      );
    wheel.add(new T.Mesh(mergeGeometries(spokes), alloy));
  }
}
brace(0, 0.56, 0.55, 0, 0.84, 0.55, 0.022);
for (const [m, gs] of parts) body.add(new T.Mesh(mergeGeometries(gs), m));
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const glb = Buffer.from(
  await new GLTFExporter().parseAsync(car, { binary: true }),
);
writeFileSync(path + "apex.glb", glb);
const js = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
window.draw=async data=>{
const car=(await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),v=>v.charCodeAt(0)).buffer,'')).scene
const s=new T.Scene(),r=new T.WebGLRenderer({alpha:true,antialias:true}),c=new T.PerspectiveCamera(30,16/9,.1,50)
r.setSize(960,540);c.position.set(4,2.55,4.75);c.lookAt(0,.45,.15)
s.add(car,new T.HemisphereLight(0xffffff,0xcaddff,1.7))
for(const x of [-2,2]){const l=new T.DirectionalLight(0xffffff,3);l.position.set(x,4,x);s.add(l)}
r.render(s,c);return r.domElement.toDataURL()
}`,
  },
  write: false,
  bundle: true,
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: js.outputFiles[0].text });
  const png = await page.evaluate(
    (d) => window.draw(d),
    glb.toString("base64"),
  );
  await sharp(Buffer.from(png.split(",")[1], "base64"))
    .webp({ quality: 92 })
    .toFile(path + "thumb.webp");
} finally {
  await browser.close();
}
