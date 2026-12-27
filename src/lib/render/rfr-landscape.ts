import * as T from "three";
import { registerCircuitWater } from "./circuit-water";

// Fixed seeds keep identical scenery in multiplayer and replays.
export function landscape(
  parent: T.Group,
  id: string,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
) {
  let seed = 17;
  for (const c of id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const coast = id === "test_pad";
  const alpine = /spa|redbull/.test(id);
  const city = coast || /monza|suzuka|hungaroring/.test(id);
  const land = new T.Group();
  land.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  parent.add(land);
  const rx = (x1 - x0) / 2,
    rz = (z1 - z0) / 2;
  const noise = Float32Array.from({ length: 1024 }, random);
  function ridge(t: number) {
    let total = 0;
    for (let i = 0; i < 6; i++) {
      const a = Math.floor(t),
        u = t - a;
      const n = T.MathUtils.lerp(
        noise[a & 1023],
        noise[(a + 1) & 1023],
        u * u * (3 - 2 * u),
      );
      total += (1 - Math.abs(2 * n - 1)) ** 2 * 0.52 ** i;
      t = t * 2.07 + 13;
    }
    return total;
  }
  // A continuous rectangular skirt starts beyond the outermost road and banks.
  const points: number[] = [],
    colors: number[] = [],
    faces: number[] = [];
  const low = new T.Color(0x4d6945),
    high = new T.Color(alpine ? 0x88919c : 0x748371);
  const steps = 256;
  for (let i = 0; i <= steps; i++) {
    const a = ((i % steps) * 2 * Math.PI) / steps;
    const d = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    const x = Math.cos(a) / d,
      z = Math.sin(a) / d;
    for (let j = 0; j < 9; j++) {
      const offset = 210 + 105 * j;
      const h =
        (alpine ? 270 : 85) *
        Math.sin((j * Math.PI) / 9) *
        (0.25 + ridge((i % steps) * 0.065 + j * 0.34)) *
        (coast ? T.MathUtils.clamp(1 - x, 0, 1) : 1);
      points.push(x * (rx + offset), h - 1, z * (rz + offset));
      colors.push(
        ...low
          .clone()
          .lerp(high, Math.min(1, h / 195))
          .toArray(),
      );
      const k = i * 9 + j;
      if (i && j) faces.push(k - 10, k - 1, k, k - 10, k, k - 9);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  land.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  function batch(
    shape: T.BufferGeometry,
    count: number,
    map: T.Texture | null = null,
  ) {
    const mesh = new T.InstancedMesh(
      shape,
      new T.MeshStandardMaterial({ roughness: 0.85, map }),
      count,
    );
    land.add(mesh);
    const dummy = new T.Object3D();
    return (
      i: number,
      x: number,
      z: number,
      w: number,
      h: number,
      b: number,
      col: number,
      base = 0,
    ) => {
      dummy.position.set(x, base + h / 2, z);
      dummy.scale.set(w, h, b);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(
        i,
        new T.Color(col).multiplyScalar(0.72 + 0.38 * random()),
      );
    };
  }
  const tree = batch(
    new T.LatheGeometry(
      [
        new T.Vector2(0, 0),
        new T.Vector2(0.5, 0),
        new T.Vector2(0.24, 0.38),
        new T.Vector2(0.42, 0.31),
        new T.Vector2(0.17, 0.66),
        new T.Vector2(0.29, 0.57),
        new T.Vector2(0, 1),
      ],
      6,
    ).translate(0, -0.5, 0),
    900,
  );
  const trunk = batch(new T.CylinderGeometry(0.5, 0.6, 1, 5), 900);
  for (let i = 0; i < 900; i++) {
    const side = i % (coast ? 3 : 4),
      distance = 65 + 125 * random();
    const x =
      side < 2
        ? (random() * 2 - 1) * rx
        : (side === 2 ? -1 : 1) * (rx + distance);
    const z =
      side >= 2 ? (random() * 2 - 1) * rz : (side ? 1 : -1) * (rz + distance);
    const h = 6 + random() * 14;
    trunk(i, x, z, 0.55, h * 0.3, 0.55, 0x513d29);
    tree(
      i,
      x,
      z,
      h * 0.47,
      h * 0.89,
      h * 0.47,
      random() < 0.5 ? 0x285337 : 0x426733,
      h * 0.21,
    );
  }
  if (city) {
    // Mipmapped window bays avoid shimmering in the distance.
    const pixels = new Uint8Array(64 * 128 * 4);
    for (let v = 0; v < 128; v++)
      for (let u = 0; u < 64; u++) {
        const pane = u % 8 > 0 && v % 8 > 1 && v % 8 < 7;
        const light = pane ? 76 + (((u >> 3) * 23 + (v >> 3) * 61) % 80) : 245;
        pixels.set(
          [light, light, Math.min(255, light + 22), 255],
          4 * (v * 64 + u),
        );
      }
    const facade = new T.DataTexture(pixels, 64, 128);
    facade.generateMipmaps = true;
    facade.minFilter = T.LinearMipmapLinearFilter;
    facade.magFilter = T.LinearFilter;
    facade.needsUpdate = true;
    const tower = batch(new T.BoxGeometry(), 64, facade),
      cap = batch(new T.BoxGeometry(), 64);
    for (let i = 0; i < 64; i++) {
      const x = ((i % 32) - 16) * 28,
        z = -rz - 122 - 46 * Math.floor(i / 32),
        h = 12 + 85 * random() ** 2,
        w = 12 + 12 * random();
      tower(i, x, z, w, h, 21, i % 3 ? 0x98afc4 : 0xded9c7);
      cap(i, x, z, w * 0.7, 4, 13, 0x4a5663, h);
    }
  }
  if (!coast) return;
  const water = new T.PlaneGeometry(1100, 2 * rz + 1500, 84, 112).rotateX(
    -Math.PI / 2,
  );
  const material = new T.MeshStandardMaterial({
    color: 0x267681,
    roughness: 0.22,
    metalness: 0.25,
  });
  material.name = "WATER";
  const ocean = new T.Mesh(water, material);
  ocean.position.set(rx + 610, 0.26, 0);
  land.add(ocean);
  registerCircuitWater(ocean);
  // Discrete directional deep-water spectrum, omega² = g k. Cache spatial phases.
  const pos = water.getAttribute("position");
  const waves = [180, 130, 90, 64, 49, 38].map((length, i) => {
    const k = (2 * Math.PI) / length,
      dir = (random() - 0.5) * 1.7;
    const phase = Float32Array.from(
      { length: pos.count },
      (_, j) => k * (pos.getX(j) * Math.cos(dir) + pos.getZ(j) * Math.sin(dir)),
    );
    return { phase, omega: Math.sqrt(9.81 * k), amp: 0.17 / (1 + i) };
  });
  let last = -Infinity;
  return (t: number) => {
    if (t - last < 1 / 24) return;
    last = t;
    for (let j = 0; j < pos.count; j++) {
      let h = 0;
      for (const wave of waves)
        h += wave.amp * Math.sin(wave.phase[j] - wave.omega * t);
      pos.setY(j, h);
    }
    pos.needsUpdate = true;
    water.computeVertexNormals();
  };
}
