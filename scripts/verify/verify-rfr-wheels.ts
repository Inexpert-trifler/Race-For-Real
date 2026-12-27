import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { strict as assert } from "node:assert";
import sharp from "sharp";
import { Group } from "three";
import { updateCorners, WHEEL_NODES } from "../../src/lib/render/corner-rig";
import { readFileSync } from "node:fs";

async function run() {
  const dir = "public/mods/rfr.f1-grid";
  const cars = JSON.parse(readFileSync(dir + "/mod.json", "utf8")).cars;
  assert.equal(cars.length, 10);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  for (const { model, id } of cars) {
    const doc = await io.read(dir + "/" + model);
    const nodes = doc.getRoot().listNodes();
    const byName = (name: string) => nodes.find((n) => n.getName() === name)!;
    assert(byName("BODY") && byName("STEER") && byName("CAR"));
    const corners = WHEEL_NODES.map((name, i) => {
      const wheel = byName(name);
      const [x, y, z] = wheel.getTranslation();
      assert(
        Math.sign(x) === (i % 2 ? 1 : -1) && Math.sign(z) === (i < 2 ? 1 : -1),
      );
      assert(wheel.listChildren().includes(byName(name + "_RIM")));
      const tread = byName(name + "_TYRE");
      assert(wheel.listChildren().includes(tread));
      const pos = tread
        .getMesh()!
        .listPrimitives()[0]
        .getAttribute("POSITION")!;
      const min = pos.getMin([]),
        max = pos.getMax([]);
      assert(Math.abs(min[1] + y) < 0.002 && Math.abs(max[1] - y) < 0.002);
      assert(Math.abs(max[2] + min[2]) < 0.004);
      const steer = new Group(),
        spin = new Group();
      steer.position.set(x, y, z);
      steer.add(spin);
      return {
        steer,
        spin,
        isFront: i < 2,
        isLeft: i % 2 === 1,
        restY: y,
        tyre: null,
      };
    });
    for (const steer of [-0.34, 0, 0.34]) {
      updateCorners(corners, steer, 1.5);
      for (const c of corners) {
        assert.equal(c.spin.rotation.x, 1.5);
        assert.equal(
          Math.sign(c.steer.rotation.y),
          c.isFront ? Math.sign(steer) : 0,
        );
      }
    }
    const thumb = await sharp(dir + "/cars/" + id + "/thumb.webp").metadata();
    assert(
      thumb.width >= 480 && thumb.height >= 270 && thumb.format === "webp",
    );
    console.log(id, "4 grounded hubs, steering, spin and thumbnail passed");
  }
}
void run();
